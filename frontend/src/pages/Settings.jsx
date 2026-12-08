import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  LogOut,
  Lock,
  User as UserIcon,
} from 'lucide-react';
import { userService } from '../services/userService';
import { useAuth } from '../hooks/useAuth';
import { Avatar } from '../components/common/Avatar';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';

export function Settings() {
  const navigate = useNavigate();
  const { user, isAuthenticated, updateUser, logout } = useAuth();
  const fileInputRef = useRef(null);

  // Profile form state
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [profileStatus, setProfileStatus] = useState({ type: '', message: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password form state
  const [oldpassword, setOldpassword] = useState('');
  const [newpassword, setNewpassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState({ type: '', message: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setAvatarPreview(user.avatarUrl || '');
    }
  }, [user]);

  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileStatus({ type: 'error', message: 'Please select an image file.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileStatus({ type: 'error', message: 'Avatar image must be under 5MB.' });
      return;
    }

    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setProfileStatus({ type: '', message: '' });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileStatus({ type: '', message: '' });

    if (!name.trim()) {
      setProfileStatus({ type: 'error', message: 'Display name cannot be empty.' });
      return;
    }

    setIsSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      if (username.trim()) {
        formData.append('username', username.trim().toLowerCase());
      }
      formData.append('bio', bio.trim());
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      const updated = await userService.updateProfile(formData);
      if (updated) {
        updateUser(updated);
      }
      setAvatarFile(null);
      setProfileStatus({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setProfileStatus({
        type: 'error',
        message:
          err.response?.data?.message || err.message || 'Failed to update profile.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordStatus({ type: '', message: '' });

    if (!oldpassword || !newpassword) {
      setPasswordStatus({
        type: 'error',
        message: 'Both current and new passwords are required.',
      });
      return;
    }
    if (newpassword.length < 6) {
      setPasswordStatus({
        type: 'error',
        message: 'New password must be at least 6 characters.',
      });
      return;
    }
    if (newpassword !== confirmPassword) {
      setPasswordStatus({
        type: 'error',
        message: 'New passwords do not match.',
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      await userService.changePassword({ oldpassword, newpassword });
      setOldpassword('');
      setNewpassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        message: 'Password changed successfully.',
      });
    } catch (err) {
      setPasswordStatus({
        type: 'error',
        message:
          err.response?.data?.message || err.message || 'Failed to change password.',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const renderBanner = (status) => {
    if (!status.message) return null;
    const isSuccess = status.type === 'success';
    return (
      <div
        role="alert"
        className={
          isSuccess
            ? 'flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300'
            : 'flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300'
        }
      >
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
        ) : (
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
        )}
        <span>{status.message}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 bg-black/80 backdrop-blur-md border-b border-zinc-800 px-4 py-3 flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-1.5 -ml-1.5 rounded-full text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-white">Settings</h1>
      </header>

      {!isAuthenticated ? (
        <EmptyState
          icon={UserIcon}
          title="Sign in to manage settings"
          description="You need to be signed in to edit your profile or change your password."
          action={
            <Link to="/login">
              <Button variant="primary" size="md">
                Sign in
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="p-4 space-y-6 pb-20">
          {/* Edit Profile Section */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-sky-400" />
              Edit profile
            </h2>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {/* Avatar Picker */}
              <div className="flex items-center gap-4">
                <div className="relative group">
                  <Avatar
                    src={avatarPreview}
                    name={name}
                    username={username}
                    size="xl"
                    className="ring-2 ring-zinc-800"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Upload new avatar"
                    className="absolute inset-0 rounded-full bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <Camera className="w-5 h-5 text-white" />
                  </button>
                </div>

                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="w-3.5 h-3.5 mr-1.5" />
                    Change avatar
                  </Button>
                  <p className="text-xs text-zinc-500 mt-1.5">
                    JPG, PNG or WebP. Max 5MB.
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-name"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Display name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={50}
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-username"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Username
                </label>
                <input
                  id="settings-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={30}
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="settings-bio"
                    className="block text-xs font-medium text-zinc-300"
                  >
                    Bio
                  </label>
                  <span className="text-xs text-zinc-500">{bio.length}/160</span>
                </div>
                <textarea
                  id="settings-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                  placeholder="Tell people a little about yourself..."
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors resize-none"
                />
              </div>

              {renderBanner(profileStatus)}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSavingProfile}
                >
                  Save profile
                </Button>
              </div>
            </form>
          </section>

          {/* Change Password Section */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-sky-400" />
                Change password
              </h2>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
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

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="settings-old-password"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Current password
                </label>
                <input
                  id="settings-old-password"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={oldpassword}
                  onChange={(e) => setOldpassword(e.target.value)}
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-new-password"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  New password
                </label>
                <input
                  id="settings-new-password"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newpassword}
                  onChange={(e) => setNewpassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-confirm-password"
                  className="block text-xs font-medium text-zinc-300 mb-1.5"
                >
                  Confirm new password
                </label>
                <input
                  id="settings-confirm-password"
                  type={showPasswords ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl bg-black border border-zinc-800 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-sky-500 transition-colors"
                />
              </div>

              {renderBanner(passwordStatus)}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  isLoading={isSavingPassword}
                >
                  Update password
                </Button>
              </div>
            </form>
          </section>

          {/* Session / Logout Section */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-white">Session</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Signed in as @{user?.username}
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="md"
              isLoading={isLoggingOut}
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              Log out
            </Button>
          </section>
        </div>
      )}
    </div>
  );
}

export default Settings;
