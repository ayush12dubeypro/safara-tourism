import crypto from 'node:crypto';

type Environment = Record<string, string | undefined>;

export class SmsProviderError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryable = false,
  ) {
    super(message);
    this.name = 'SmsProviderError';
  }
}

type TwilioConfiguration = {
  provider: 'twilio';
  configured: boolean;
  callbackConfigured: boolean;
  accountSid: string;
  username: string;
  password: string;
  messagingServiceSid: string;
  fromNumber: string;
  statusCallbackUrl: string;
  webhookAuthToken: string;
};

type Msg91Configuration = {
  provider: 'msg91';
  configured: boolean;
  callbackConfigured: false;
  apiKey: string;
  flowId: string;
  messageVariable: string;
  senderId: string;
};

type EmptyConfiguration = {
  provider: '' | string;
  configured: false;
  callbackConfigured: false;
};

export type SmsConfiguration = TwilioConfiguration | Msg91Configuration | EmptyConfiguration;

const value = (entry: string | undefined) => entry?.trim() || '';
const isHttpsUrl = (entry: string) => {
  try { return new URL(entry).protocol === 'https:'; } catch { return false; }
};

export function resolveSmsConfiguration(
  environment: Environment = process.env,
  nodeEnvironment = environment.NODE_ENV || 'development',
  appBaseUrl = environment.APP_BASE_URL || 'http://localhost:5173',
): SmsConfiguration {
  const provider = value(environment.SMS_PROVIDER).toLowerCase();
  if (provider === 'twilio') {
    const accountSid = value(environment.TWILIO_ACCOUNT_SID || environment.SMS_ACCOUNT_SID);
    const apiKey = value(environment.TWILIO_API_KEY);
    const apiSecret = value(environment.TWILIO_API_SECRET);
    const authToken = value(environment.TWILIO_AUTH_TOKEN || environment.SMS_AUTH_TOKEN);
    const messagingServiceSid = value(environment.TWILIO_MESSAGING_SERVICE_SID);
    const fromNumber = value(environment.TWILIO_FROM_NUMBER || environment.SMS_SENDER_ID);
    const production = nodeEnvironment === 'production';
    const usingApiKey = Boolean(accountSid && apiKey && apiSecret);
    const usingDevelopmentToken = !production && Boolean(accountSid && authToken);
    const username = usingApiKey ? apiKey : usingDevelopmentToken ? accountSid : '';
    const password = usingApiKey ? apiSecret : usingDevelopmentToken ? authToken : '';
    const hasSender = Boolean(messagingServiceSid || (!production && fromNumber));
    const fallbackCallback = `${appBaseUrl.replace(/\/$/, '')}/api/webhooks/sms/twilio`;
    const statusCallbackUrl = value(environment.SOS_STATUS_CALLBACK_URL) || (!production ? fallbackCallback : '');
    const validCallback = Boolean(statusCallbackUrl && (!production || isHttpsUrl(statusCallbackUrl)));
    return {
      provider,
      configured: Boolean(accountSid && username && password && hasSender && validCallback),
      callbackConfigured: Boolean(validCallback && authToken),
      accountSid,
      username,
      password,
      messagingServiceSid,
      fromNumber,
      statusCallbackUrl,
      webhookAuthToken: authToken,
    };
  }

  if (provider === 'msg91') {
    const apiKey = value(environment.SMS_API_KEY);
    const flowId = value(environment.SMS_FLOW_ID || environment.SMS_TEMPLATE_ID);
    const messageVariable = value(environment.SMS_FLOW_MESSAGE_VARIABLE) || 'safara_message';
    return {
      provider,
      configured: Boolean(apiKey && flowId && /^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(messageVariable)),
      callbackConfigured: false,
      apiKey,
      flowId,
      messageVariable,
      senderId: value(environment.SMS_SENDER_ID),
    };
  }

  return { provider, configured: false, callbackConfigured: false };
}

export interface SmsResult {
  providerMessageId: string;
  status: 'provider_accepted';
}

export async function sendSms(
  configuration: SmsConfiguration,
  to: string,
  body: string,
  fetcher: typeof fetch = fetch,
): Promise<SmsResult> {
  if (!/^\+[1-9]\d{7,14}$/.test(to)) {
    throw new SmsProviderError(422, 'INVALID_PHONE', 'The emergency contact number must use E.164 format.');
  }
  if (!configuration.configured) {
    throw new SmsProviderError(503, 'SMS_PROVIDER_NOT_CONFIGURED', 'SMS provider credentials are incomplete.');
  }

  if (configuration.provider === 'twilio') {
    const form = new URLSearchParams({ To: to, Body: body, StatusCallback: configuration.statusCallbackUrl });
    if (configuration.messagingServiceSid) form.set('MessagingServiceSid', configuration.messagingServiceSid);
    else form.set('From', configuration.fromNumber);
    const response = await fetcher(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(configuration.accountSid)}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${configuration.username}:${configuration.password}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form,
    });
    const data = await response.json().catch(() => ({})) as { sid?: string; status?: string };
    const rejected = ['failed', 'undelivered', 'canceled'].includes(String(data.status || '').toLowerCase());
    if (!response.ok || !data.sid || rejected) {
      throw new SmsProviderError(response.status >= 500 || response.status === 429 ? 502 : 422, 'SMS_DISPATCH_FAILED', 'SMS provider rejected the dispatch.', response.status >= 500 || response.status === 429);
    }
    return { providerMessageId: data.sid, status: 'provider_accepted' };
  }

  if (configuration.provider === 'msg91') {
    const recipient: Record<string, string> = { mobiles: to.slice(1), [configuration.messageVariable]: body };
    const payload: Record<string, unknown> = { flow_id: configuration.flowId, recipients: [recipient] };
    if (configuration.senderId) payload.sender = configuration.senderId;
    const response = await fetcher('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: { authkey: configuration.apiKey, accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({})) as { type?: string; request_id?: string };
    if (!response.ok || data.type === 'error' || !data.request_id) {
      throw new SmsProviderError(response.status >= 500 || response.status === 429 ? 502 : 422, 'SMS_DISPATCH_FAILED', 'SMS provider rejected the dispatch.', response.status >= 500 || response.status === 429);
    }
    return { providerMessageId: String(data.request_id), status: 'provider_accepted' };
  }

  throw new SmsProviderError(503, 'SMS_PROVIDER_NOT_CONFIGURED', 'SMS provider is not configured.');
}

export function validTwilioSignature(url: string, parameters: Record<string, unknown>, signature: string, authToken: string) {
  if (!signature || !authToken) return false;
  const signed = Object.keys(parameters).sort().reduce((result, key) => `${result}${key}${String(parameters[key] ?? '')}`, url);
  const expected = crypto.createHmac('sha1', authToken).update(signed).digest('base64');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}
