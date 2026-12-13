import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Camera, Trash2, CheckCircle2, Lock, RotateCcw } from 'lucide-react';

export default function ProfileView() {
  const { currentUser, updateUserProfile, risks = [], messages = [] } = useApp();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [extension, setExtension] = useState(currentUser?.extension || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [branch, setBranch] = useState(currentUser?.branch || '');
  const [area, setArea] = useState(currentUser?.area || '');
  const [region, setRegion] = useState(currentUser?.region || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [profileImage, setProfileImage] = useState(currentUser?.profileImage || null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setExtension(currentUser.extension || '');
      setDepartment(currentUser.department || '');
      setBranch(currentUser.branch || '');
      setArea(currentUser.area || '');
      setRegion(currentUser.region || '');
      setBio(currentUser.bio || '');
      setProfileImage(currentUser.profileImage || null);
    }
  }, [currentUser]);

  const userIds = useMemo(() => {
    if (!currentUser) return [];
    return [currentUser.id, currentUser.firebaseUid, currentUser.uid]
      .filter(Boolean)
      .map(String);
  }, [currentUser]);

  const myRisksCount = useMemo(() => {
    if (!currentUser || userIds.length === 0) return 0;
    return risks.filter((r) => userIds.includes(String(r.reportedBy?.id || ''))).length;
  }, [risks, currentUser, userIds]);

  const myAssignedCount = useMemo(() => {
    if (!currentUser || userIds.length === 0) return 0;
    return risks.filter(
      (r) =>
        (r.assignedOwnerId && userIds.includes(String(r.assignedOwnerId))) ||
        (currentUser.name &&
          typeof r.assignedOwner === 'string' &&
          r.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase()))
    ).length;
  }, [risks, currentUser, userIds]);

  const myMessagesCount = useMemo(() => {
    if (!currentUser || userIds.length === 0) return 0;
    return messages.filter((m) => userIds.includes(String(m.senderId || ''))).length;
  }, [messages, currentUser, userIds]);

  if (!currentUser) return null;

  const isDirty =
    name !== (currentUser.name || '') ||
    phone !== (currentUser.phone || '') ||
    extension !== (currentUser.extension || '') ||
    department !== (currentUser.department || '') ||
    branch !== (currentUser.branch || '') ||
    area !== (currentUser.area || '') ||
    region !== (currentUser.region || '') ||
    bio !== (currentUser.bio || '') ||
    profileImage !== (currentUser.profileImage || null);

  const initials = useMemo(() => {
    const source = (name || currentUser.name || 'EE').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase() || 'EE';
  }, [name, currentUser.name]);

  const accessSummary = useMemo(() => {
    const rights = [
      currentUser.canReviewAndPublish ? 'Review & Publish' : null,
      currentUser.canManagePermissions ? 'Manage Permissions' : null,
      currentUser.canAccessFraudRegister ? 'Fraud Register' : null,
    ].filter(Boolean);
    return rights.length > 0 ? rights.join(' · ') : 'Standard Staff Access';
  }, [currentUser]);

  const locationSummary = useMemo(() => {
    return [currentUser.branch || branch, currentUser.area || area, currentUser.region || region]
      .filter(Boolean)
      .join(' · ');
  }, [currentUser.branch, currentUser.area, currentUser.region, branch, area, region]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }

    setIsProcessingImg(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 320;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setProfileImage(dataUrl);
        setIsProcessingImg(false);

        updateUserProfile({ profileImage: dataUrl });
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 3000);
      };
      img.src = event.target?.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setProfileImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    updateUserProfile({ profileImage: null });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleDiscardChanges = () => {
    setName(currentUser.name || '');
    setPhone(currentUser.phone || '');
    setExtension(currentUser.extension || '');
    setDepartment(currentUser.department || '');
    setBranch(currentUser.branch || '');
    setArea(currentUser.area || '');
    setRegion(currentUser.region || '');
    setBio(currentUser.bio || '');
    setProfileImage(currentUser.profileImage || null);
    setSavedNotice(false);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const ok = updateUserProfile({
      name,
      phone,
      extension,
      department,
      branch,
      area,
      region,
      bio,
      profileImage,
    });
    if (ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    }
  };

  const inputClass =
    'w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition';

  const lockedClass =
    'w-full bg-slate-100 border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-500 font-mono cursor-not-allowed';

  return (
    <div className="max-w-4xl mx-auto pb-16 pt-2 space-y-6">
      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Staff Profile</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Your staff details, contact channels, and work assignment.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Saved</span>
            </span>
          )}
          {isDirty && !savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              <span>Unsaved</span>
            </span>
          )}
        </div>
      </div>

      {/* Photo & Key Staff Info Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-800 font-bold text-lg flex items-center justify-center border border-slate-200 overflow-hidden">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt={name || currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingImg}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-xs transition"
                title="Upload photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 truncate">
                  {name || currentUser.name}
                </h2>
                <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                  {currentUser.staffId}
                </span>
              </div>
              <p className="text-xs font-medium text-emerald-800 mt-0.5">{currentUser.role}</p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {[currentUser.department || department, locationSummary].filter(Boolean).join(' · ') ||
                  'Department and location not set'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingImg}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium transition"
            >
              {isProcessingImg ? 'Uploading...' : profileImage ? 'Change photo' : 'Upload photo'}
            </button>
            {profileImage && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="p-2 text-slate-500 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition"
                title="Remove photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Key Account & Activity Details */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <span className="text-slate-400 block">Activity</span>
            <span className="font-semibold text-slate-900 mt-0.5 block">
              {myRisksCount} reports · {myAssignedCount} mitigations · {myMessagesCount} messages
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <span className="text-slate-400 block">Permissions</span>
            <span className="font-semibold text-slate-900 mt-0.5 block">{accessSummary}</span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <span className="text-slate-400 block">Delegated By</span>
            <span className="font-semibold text-slate-900 mt-0.5 block">
              {currentUser.delegatedBy || 'Direct assignment'}
            </span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <span className="text-slate-400 block">Direct Contact</span>
            <span className="font-semibold text-slate-900 mt-0.5 block truncate">
              {[phone || 'No phone', extension].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="name" className="text-xs font-semibold text-slate-700 block">
              Full name
            </label>
            <input
              id="name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="email" className="text-xs font-semibold text-slate-700 block">
                Email
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Lock className="w-3 h-3" />
                <span>Fixed</span>
              </span>
            </div>
            <input id="email" type="text" disabled value={currentUser.email} className={lockedClass} />
          </div>

          <div className="space-y-1">
            <label htmlFor="phone" className="text-xs font-semibold text-slate-700 block">
              Phone
            </label>
            <input
              id="phone"
              type="text"
              placeholder="+234 803 123 4567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="extension" className="text-xs font-semibold text-slate-700 block">
              Extension
            </label>
            <input
              id="extension"
              type="text"
              placeholder="ext. 4012"
              value={extension}
              onChange={(e) => setExtension(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="department" className="text-xs font-semibold text-slate-700 block">
              Department
            </label>
            <input
              id="department"
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="branch" className="text-xs font-semibold text-slate-700 block">
              Branch
            </label>
            <input
              id="branch"
              type="text"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="area" className="text-xs font-semibold text-slate-700 block">
              Area
            </label>
            <input
              id="area"
              type="text"
              placeholder="e.g. Lekki"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="region" className="text-xs font-semibold text-slate-700 block">
              Region
            </label>
            <input
              id="region"
              type="text"
              placeholder="e.g. Lagos"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="bio" className="text-xs font-semibold text-slate-700 block">
                Bio
              </label>
              <span className="font-mono text-[11px] text-slate-400">{bio.length}/280</span>
            </div>
            <textarea
              id="bio"
              rows={3}
              maxLength={280}
              placeholder="Short note about your role..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={`${inputClass} resize-none`}
            />
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            Role: <span className="text-slate-600 font-medium">{currentUser.role}</span> · ID:{' '}
            <span className="font-mono text-slate-600">{currentUser.staffId}</span>
          </p>

          <div className="flex items-center gap-2">
            {isDirty && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-xs transition"
            >
              Save changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
