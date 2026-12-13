import React, { createContext, useContext, useState } from 'react';

const DestinationContext = createContext();

export function useDestinationContext() {
  return useContext(DestinationContext);
}

export function DestinationProvider({ children }) {
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [originRect, setOriginRect] = useState(null);
  const [originElement, setOriginElement] = useState(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  const openDestination = (destination, rect, element) => {
    setOriginRect(rect);
    setOriginElement(element);
    setSelectedDestination(destination);
    setIsVideoModalOpen(true);
  };

  const closeDestination = () => {
    setIsVideoModalOpen(false);
    // Note: selectedDestination and originRect remain for the closing animation,
    // they can be fully cleared after animation if needed by the modal component itself.
  };

  const fullyCloseDestination = () => {
    setSelectedDestination(null);
    setOriginRect(null);
    if (originElement) {
      originElement.focus();
    }
  };

  return (
    <DestinationContext.Provider value={{ 
      selectedDestination, 
      originRect, 
      originElement,
      isVideoModalOpen,
      openDestination, 
      closeDestination,
      fullyCloseDestination
    }}>
      {children}
    </DestinationContext.Provider>
  );
}
