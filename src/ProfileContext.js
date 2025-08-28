import React, { createContext, useContext, useState } from 'react';

const ProfileContext = createContext();

export const ProfileProvider = ({ children }) => {
  const [dateRange, setDateRange] = useState("30d");

  const updateDateRange = (newRange) => {
    setDateRange(newRange);
  };

  return (
    <ProfileContext.Provider value={{ dateRange, updateDateRange }}>
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
};
