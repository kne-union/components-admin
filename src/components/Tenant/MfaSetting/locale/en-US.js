const locale = {
  MfaSetting: 'MFA Settings',
  MfaDescription:
    'When enabled, members must complete one of the selected methods to enter this tenant. Authenticator secrets and device credentials belong to the account and are shared across tenants. SMS remains the default.',
  MfaTitle: 'Two-step verification',
  Enabled: 'Enabled',
  Disabled: 'Disabled',
  MfaEnabled: 'Require verification',
  MfaMethods: 'Methods',
  MethodSms: 'Text message',
  MethodEmail: 'Email code',
  MethodTotp: 'Authenticator',
  MethodWebauthn: 'This device',
  MaxAge: 'Verification validity',
  MaxAgeMinutes: 'Verification validity (minutes)',
  MaxAgeTips: 'After this period, entering the tenant requires verification again, whether or not the member signed out. 0 uses the default of 24 hours',
  MaxAgeEveryTime: 'Default 24 hours',
  Days: '{count}d',
  Hours: '{count}h',
  Minutes: '{count}min',
  Seconds: '{count}s',
  Edit: 'Edit',
  Save: 'Save',
  Cancel: 'Cancel',
  SaveSuccess: 'Saved'
};

export default locale;
