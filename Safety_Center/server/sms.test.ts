import crypto from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { resolveSmsConfiguration, sendSms, validTwilioSignature } from './sms';

describe('Twilio SMS adapter', () => {
  it('recognizes the production API key and Messaging Service variables', () => {
    const configuration = resolveSmsConfiguration({
      SMS_PROVIDER: 'twilio', NODE_ENV: 'production',
      TWILIO_ACCOUNT_SID: 'ACaccount', TWILIO_API_KEY: 'SKkey', TWILIO_API_SECRET: 'secret',
      TWILIO_MESSAGING_SERVICE_SID: 'MGservice', SOS_STATUS_CALLBACK_URL: 'https://api.example.com/api/webhooks/sms/twilio',
    });
    expect(configuration.configured).toBe(true);
    expect(configuration.callbackConfigured).toBe(false);
  });

  it('supports the existing Account SID/Auth Token sender flow only in development', () => {
    const environment = {
      SMS_PROVIDER: 'twilio', TWILIO_ACCOUNT_SID: 'ACaccount', TWILIO_AUTH_TOKEN: 'token', TWILIO_FROM_NUMBER: '+14155550100',
    };
    expect(resolveSmsConfiguration(environment, 'development').configured).toBe(true);
    expect(resolveSmsConfiguration(environment, 'production').configured).toBe(false);
  });

  it('sends through Twilio and returns only after a provider message ID is acknowledged', async () => {
    const configuration = resolveSmsConfiguration({
      SMS_PROVIDER: 'twilio', NODE_ENV: 'production',
      TWILIO_ACCOUNT_SID: 'ACaccount', TWILIO_API_KEY: 'SKkey', TWILIO_API_SECRET: 'secret',
      TWILIO_MESSAGING_SERVICE_SID: 'MGservice', SOS_STATUS_CALLBACK_URL: 'https://api.example.com/api/webhooks/sms/twilio',
    });
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const form = init?.body as URLSearchParams;
      expect(form.get('To')).toBe('+919876543210');
      expect(form.get('MessagingServiceSid')).toBe('MGservice');
      expect(form.get('StatusCallback')).toBe('https://api.example.com/api/webhooks/sms/twilio');
      expect(form.has('From')).toBe(false);
      return new Response(JSON.stringify({ sid: 'SMaccepted', status: 'queued' }), { status: 201, headers: { 'Content-Type': 'application/json' } });
    }) as typeof fetch;
    await expect(sendSms(configuration, '+919876543210', 'SAFARA SOS', fetcher)).resolves.toEqual({ providerMessageId: 'SMaccepted', status: 'provider_accepted' });
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('rejects invalid recipient numbers before contacting the provider', async () => {
    const configuration = resolveSmsConfiguration({ SMS_PROVIDER: 'twilio' });
    const fetcher = vi.fn() as unknown as typeof fetch;
    await expect(sendSms(configuration, '9876543210', 'SOS', fetcher)).rejects.toMatchObject({ code: 'INVALID_PHONE' });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('validates Twilio callbacks using the account Auth Token', () => {
    const url = 'https://api.example.com/api/webhooks/sms/twilio';
    const parameters = { MessageSid: 'SMaccepted', MessageStatus: 'delivered' };
    const signed = Object.keys(parameters).sort().reduce((result, key) => `${result}${key}${parameters[key as keyof typeof parameters]}`, url);
    const signature = crypto.createHmac('sha1', 'auth-token').update(signed).digest('base64');
    expect(validTwilioSignature(url, parameters, signature, 'auth-token')).toBe(true);
    expect(validTwilioSignature(url, parameters, signature, 'wrong-token')).toBe(false);
  });
});
