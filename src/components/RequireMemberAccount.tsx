import React from 'react';
import { Navigate } from 'react-router-dom';

interface RequireMemberAccountProps {
  userData: any;
  children: React.ReactNode;
}

export default function RequireMemberAccount({ userData, children }: RequireMemberAccountProps) {
  if (userData?.accountType === 'merchant') {
    return <Navigate to="/" />;
  }

  return <>{children}</>;
}
