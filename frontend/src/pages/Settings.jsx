import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  Settings2,
  Camera,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  LogOut,
  LogIn,
  ExternalLink,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { userService } from '../services/userService';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { cn } from '../utils/cn';

const SETTINGS_TABS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'account', label: 'Account', icon: Settings2 },
];

function StatusBanner({ status }) {
  if (!status) return null;
  const isSuccess = status.type === 'success';
  const Icon = isSuccess ? CheckCircle2 : AlertCircle;

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs',
        isSuccess
          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          : 'bg-red-500/10 border-red-500/20 text-red-400'
      )}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{status.message}</span>
    </div>
  );
}

export function Settings() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile');

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState(null);

  // Password form state
  const [oldpassword, setOldpassword] = useState('');
  const [newpassword, setNewpassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState(null);

  // Session logout state
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setUsername(user?.username || '');
    setBio(user?.bio || '');
  }, [user]);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const clearSelectedAvatar = () => {
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProfileStatus({
        type: 'error',
        message: 'Please select an image file (PNG, JPG, WebP).',
      });
      return;
    }
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setProfileStatus(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const hasProfileChanges =
    Boolean(avatarFile) ||
    name.trim() !== (user?.name || '') ||
    username.trim().toLowerCase() !== (user?.username || '').toLowerCase() ||
    bio.trim() !== (user?.bio || '');

  const handleResetProfile = () => {
    setName(user?.name || '');
    setUsername(user?.username || '');
    setBio(user?.bio || '');
    setProfileStatus(null);
    clearSelectedAvatar();
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const trimmedBio = bio.trim();

    if (!trimmedName) {
      setProfileStatus({ type: 'error', message: 'Display name is required.' });
      return;
    }
    if (!/^[a-z0-9_]{2,30}$/.test(normalizedUsername)) {
      setProfileStatus({
        type: 'error',
        message:
          'Username must be 2–30 characters using letters, numbers, or underscores.',
      });
      return;
    }
    if (trimmedBio.length > 160) {
      setProfileStatus({
        type: 'error',
        message: 'Bio cannot exceed 160 characters.',
      });
      return;
    }

    setIsSavingProfile(true);
    setProfileStatus(null);

    try {
      let payload;
      if (avatarFile) {
        const formData = new FormData();
        formData.append('name', trimmedName);
        formData.append('username', normalizedUsername);
        formData.append('bio', trimmedBio);
        formData.append('avatar', avatarFile);
        payload = formData;
      } else {
        payload = {
          name: trimmedName,
          username: normalizedUsername,
          bio: trimmedBio,
        };
      }

      const updatedUser = await userService.updateProfile(payload);
      if (updatedUser) {
        updateUser(updatedUser);
      }
      clearSelectedAvatar();
      setProfileStatus({
        type: 'success',
        message: 'Profile updated successfully.',
      });
    } catch (err) {
      setProfileStatus({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Failed to update profile. Please try again.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!oldpassword || !newpassword || !confirmPassword) {
      setPasswordStatus({
        type: 'error',
        message: 'Please fill in all password fields.',
      });
      return;
    }
    if (newpassword.length < 7 || !/[^a-zA-Z0-9]/.test(newpassword)) {
      setPasswordStatus({
        type: 'error',
        message:
          'New password must be at least 7 characters and include a special character.',
      });
      return;
    }
    if (newpassword !== confirmPassword) {
      setPasswordStatus({
        type: 'error',
        message: 'New password and confirmation do not match.',
      });
      return;
    }
    if (oldpassword === newpassword) {
      setPasswordStatus({
        type: 'error',
        message: 'New password must be different from your current password.',
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await userService.changePassword({ oldpassword, newpassword });
      setOldpassword('');
      setNewpassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message:
          err.response?.data?.message ||
          'Could not change password. Verify your current password.',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (!user) {
    return (
      <div className="w-full">
        <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md px-4 py-3.5 border-b border-neutral-800">
          <h1 className="text-lg font-bold text-neutral-100">Settings</h1>
        </div>

        <div className="p-4 sm:p-6">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-8 text-center max-w-md mx-auto mt-8 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300">
              <Settings2 className="w-6 h-6 stroke-[1.75]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold text-neutral-100">
                Sign in to manage your account
              </h2>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Edit your profile, update your avatar and bio, or change your
                password once you are signed in.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/login')}
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/register')}
              >
                Create Account
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const userId = user._id || user.id;

  return (
    <div className="w-full">
      {/* Sticky Header + Tabs */}
      <div className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-neutral-800">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-neutral-100 leading-tight">
              Settings
            </h1>
            <p className="text-xs text-neutral-500">@{user.username}</p>
          </div>
          {userId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(`/profile/${userId}`)}
              className="text-xs text-neutral-400 hover:text-neutral-100"
            >
              View profile
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>

        <div className="flex border-t border-neutral-800/70">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="relative flex-1 py-3 flex items-center justify-center gap-2 text-sm transition-colors hover:bg-neutral-900/40"
              >
                <Icon
                  className={cn(
                    'w-4 h-4',
                    isActive ? 'text-white' : 'text-neutral-500'
                  )}
                />
                <span
                  className={cn(
                    'text-[13px] font-medium',
                    isActive ? 'text-neutral-100 font-semibold' : 'text-neutral-500'
                  )}
                >
                  {tab.label}
                </span>
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[3px] w-14 rounded-full bg-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 sm:p-6 max-w-2xl">
        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-5 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-neutral-100">
                  Public Profile
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Customize how your name, handle, bio, and photo appear across posts.
                </p>
              </div>

              {/* Avatar Picker */}
              <div className="flex items-center gap-4 pt-1">
                <Avatar
                  key={avatarPreview || user.avatarUrl || 'initials'}
                  src={avatarPreview || user.avatarUrl}
                  name={name || user.name}
                  username={username || user.username}
                  size="xl"
                  className="ring-2 ring-neutral-800"
                />
                <div className="space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Change photo
                    </Button>
                    {avatarFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={clearSelectedAvatar}
                        className="text-neutral-400 hover:text-red-400"
                      >
                        <X className="w-3.5 h-3.5" />
                        Clear
                      </Button>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500">
                    JPG, PNG, or WebP. Uploaded when you save changes.
                  </p>
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="Your display name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                />
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                    @
                  </span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    maxLength={30}
                    placeholder="username"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                  />
                </div>
              </div>

              {/* Bio */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-neutral-400">
                    Bio
                  </label>
                  <span
                    className={cn(
                      'text-[11px] font-mono',
                      bio.length > 150 ? 'text-amber-400' : 'text-neutral-500'
                    )}
                  >
                    {bio.length}/160
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                  placeholder="Tell people a little about yourself..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600 resize-none"
                />
              </div>

              <StatusBanner status={profileStatus} />

              <div className="flex items-center justify-end gap-2.5 pt-1">
                {hasProfileChanges && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetProfile}
                    disabled={isSavingProfile}
                  >
                    Reset
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSavingProfile}
                  disabled={!hasProfileChanges || isSavingProfile}
                >
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Security Tab */}
        {activeTab === 'security' && (
          <form onSubmit={handleChangePassword} className="space-y-6">
            <div className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-neutral-100">
                    Change Password
                  </h2>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Use at least 7 characters with one special character.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-200 px-2.5 py-1.5 rounded-lg hover:bg-neutral-900 transition-colors"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Show
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Current Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={oldpassword}
                  onChange={(e) => setOldpassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={newpassword}
                  onChange={(e) => setNewpassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-neutral-600"
                />
              </div>

              <StatusBanner status={passwordStatus} />

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isChangingPassword}
                  disabled={
                    !oldpassword ||
                    !newpassword ||
                    !confirmPassword ||
                    isChangingPassword
                  }
                >
                  Update Password
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Account Tab */}
        {activeTab === 'account' && (
          <div className="space-y-5">
            <section className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-neutral-100">
                  Account Information
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Your account details and follower stats.
                </p>
              </div>

              <div className="divide-y divide-neutral-800/70 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-neutral-500">Username</span>
                  <span className="text-neutral-200 font-mono">
                    @{user.username}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-neutral-500">Email</span>
                  <span className="text-neutral-200">{user.email}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-neutral-500">Followers / Following</span>
                  <span className="text-neutral-200 font-mono">
                    {user.followersCount ?? 0} / {user.followingCount ?? 0}
                  </span>
                </div>
                {user.createdAt && (
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-neutral-500">Joined</span>
                    <span className="text-neutral-200">
                      {new Date(user.createdAt).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-neutral-800 bg-neutral-950/60 p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-100">
                  Session
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Sign out of your account on this browser.
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={handleLogout}
                isLoading={isLoggingOut}
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </Button>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
