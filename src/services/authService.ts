import { UserProfile, UserRole } from '../types/pras';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  agencyName?: string;
  phone?: string;
  officerId?: string;
  designation?: string;
  avatarUrl?: string;
  created_at: string;
  lastLoginAt?: string;
}

const STORAGE_KEY_ACCOUNTS = 'pras_registered_accounts';
const STORAGE_KEY_ACTIVE_USER = 'pras_active_user';

// Initial pre-registered system accounts
const DEFAULT_SYSTEM_ACCOUNTS: UserAccount[] = [
  {
    id: 'usr-citizen-01',
    name: 'Rahul Sharma',
    email: 'rahul.citizen@pras.in',
    password: 'Password@123',
    role: 'citizen',
    phone: '+91 98101 23456',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    created_at: '2026-01-15T08:00:00Z',
  },
  {
    id: 'usr-auth-01',
    name: 'Inspector Vikram Singh',
    email: 'vikram.singh@morth.gov.in',
    password: 'Password@123',
    role: 'authority',
    agencyName: 'MoRTH — Ministry of Road Transport & Highways / Traffic Police',
    officerId: 'DTP-ITS-OFFICER-491',
    phone: '+91 98711 54321',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
    created_at: '2025-11-01T10:30:00Z',
  },
  {
    id: 'usr-gov-01',
    name: 'Director Ananya Verma',
    email: 'ananya.verma@nhai.gov.in',
    password: 'Password@123',
    role: 'government',
    agencyName: 'National Highways Authority of India (NHAI)',
    designation: 'Chief Road Safety Director',
    phone: '+91 99100 88990',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    created_at: '2025-08-20T14:15:00Z',
  },
];

export const getRegisteredAccounts = (): UserAccount[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Error reading registered accounts:', e);
  }
  // Initialize with system accounts
  try {
    localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(DEFAULT_SYSTEM_ACCOUNTS));
  } catch (e) {}
  return DEFAULT_SYSTEM_ACCOUNTS;
};

export const saveRegisteredAccounts = (accounts: UserAccount[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(accounts));
  } catch (e) {
    console.error('Failed to save accounts to database:', e);
  }
};

export const getActiveUserSession = (): UserProfile | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVE_USER);
    if (raw) {
      const user = JSON.parse(raw);
      if (user && user.id && user.email) {
        return user;
      }
    }
  } catch (e) {
    console.warn('Error reading active user session:', e);
  }
  return null;
};

export const setActiveUserSession = (user: UserProfile | null): void => {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEY_ACTIVE_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY_ACTIVE_USER);
    }
  } catch (e) {
    console.error('Failed to persist user session:', e);
  }
};

export interface SignInParams {
  email: string;
  password: string;
  expectedRole?: UserRole;
  rememberMe?: boolean;
}

export interface SignUpParams {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  agencyName?: string;
  phone?: string;
  officerId?: string;
  designation?: string;
}

export const authenticateUser = async ({
  email,
  password,
  expectedRole,
  rememberMe = true,
}: SignInParams): Promise<{ success: boolean; user?: UserProfile; error?: string }> => {
  // Simulate realistic network latency
  await new Promise((resolve) => setTimeout(resolve, 350));

  const trimmedEmail = email.trim().toLowerCase();
  const trimmedPassword = password.trim();

  if (!trimmedEmail) {
    return { success: false, error: 'Email address is required.' };
  }

  // Basic email pattern validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  if (!trimmedPassword) {
    return { success: false, error: 'Password is required.' };
  }

  const accounts = getRegisteredAccounts();
  const account = accounts.find((acc) => acc.email.toLowerCase() === trimmedEmail);

  if (!account) {
    return {
      success: false,
      error: `No registered account found with email "${trimmedEmail}". Please check your email or create a new account.`,
    };
  }

  if (account.password !== trimmedPassword) {
    return {
      success: false,
      error: 'Incorrect password. Please verify your credentials and try again.',
    };
  }

  // If expected role was selected and differs, update or warn
  if (expectedRole && account.role !== expectedRole) {
    // We allow logging in but notify/preserve the real user's actual registered role
  }

  // Update lastLoginAt in database
  const updatedAccounts = accounts.map((acc) =>
    acc.id === account.id ? { ...acc, lastLoginAt: new Date().toISOString() } : acc
  );
  saveRegisteredAccounts(updatedAccounts);

  const userProfile: UserProfile = {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    agencyName: account.agencyName,
    avatarUrl: account.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(account.name)}&background=4f46e5&color=fff`,
    phone: account.phone,
    officerId: account.officerId,
    designation: account.designation,
    created_at: account.created_at,
  };

  if (rememberMe) {
    setActiveUserSession(userProfile);
  }

  return { success: true, user: userProfile };
};

export const registerUser = async (params: SignUpParams): Promise<{ success: boolean; user?: UserProfile; error?: string }> => {
  await new Promise((resolve) => setTimeout(resolve, 400));

  const trimmedName = params.name.trim();
  const trimmedEmail = params.email.trim().toLowerCase();
  const trimmedPassword = params.password.trim();

  if (!trimmedName || trimmedName.length < 2) {
    return { success: false, error: 'Please enter your full name (minimum 2 characters).' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  if (trimmedPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' };
  }

  const accounts = getRegisteredAccounts();
  const existing = accounts.find((acc) => acc.email.toLowerCase() === trimmedEmail);

  if (existing) {
    return {
      success: false,
      error: `An account is already registered with "${trimmedEmail}". Please sign in instead.`,
    };
  }

  // Custom agency defaults based on role
  let defaultAgency = params.agencyName?.trim();
  if (!defaultAgency) {
    if (params.role === 'authority') {
      defaultAgency = 'State Traffic Management Authority';
    } else if (params.role === 'government') {
      defaultAgency = 'National Road Safety Department';
    }
  }

  const newAccount: UserAccount = {
    id: `usr-${params.role}-${Date.now()}`,
    name: trimmedName,
    email: trimmedEmail,
    password: trimmedPassword,
    role: params.role,
    agencyName: defaultAgency,
    phone: params.phone?.trim() || undefined,
    officerId: params.officerId?.trim() || undefined,
    designation: params.designation?.trim() || undefined,
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(trimmedName)}&background=4f46e5&color=fff`,
    created_at: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  const updatedList = [newAccount, ...accounts];
  saveRegisteredAccounts(updatedList);

  const userProfile: UserProfile = {
    id: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    role: newAccount.role,
    agencyName: newAccount.agencyName,
    avatarUrl: newAccount.avatarUrl,
    phone: newAccount.phone,
    officerId: newAccount.officerId,
    designation: newAccount.designation,
    created_at: newAccount.created_at,
  };

  setActiveUserSession(userProfile);

  return { success: true, user: userProfile };
};

export const resetUserPassword = async (
  email: string,
  newPass: string
): Promise<{ success: boolean; error?: string }> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const trimmedEmail = email.trim().toLowerCase();
  const accounts = getRegisteredAccounts();
  const idx = accounts.findIndex((acc) => acc.email.toLowerCase() === trimmedEmail);

  if (idx === -1) {
    return { success: false, error: `No registered account found with email "${trimmedEmail}".` };
  }

  if (newPass.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters.' };
  }

  accounts[idx].password = newPass;
  saveRegisteredAccounts(accounts);

  return { success: true };
};
