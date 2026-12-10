import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Camera, 
  Trash2, 
  CheckCircle2, 
  Lock,
  RotateCcw
} from 'lucide-react';

export default function ProfileView() {
  const { currentUser, updateUserProfile, risks = [], messages = [] } = useApp();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [extension, setExtension] = useState(currentUser?.extension || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [branch, setBranch] = useState(currentUser?.branch || '');
  const [area, setArea] = useState(currentUser?.area || '');
  const [bio, setBio] = useState(currentUser?.bio || '');
  const [profileImage, setProfileImage] = useState(currentUser?.profileImage || null);
  const [isProcessingImg, setIsProcessingImg] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Sync local form state whenever currentUser changes or reloads from LocalStorage
  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setExtension(currentUser.extension || '');
      setDepartment(currentUser.department || '');
      setBranch(currentUser.branch || '');
      setArea(currentUser.area || '');
      setBio(currentUser.bio || '');
      setProfileImage(currentUser.profileImage || null);
    }
  }, [currentUser]);

  const myRisksCount = useMemo(() => {
    if (!currentUser) return 0;
    return risks.filter((r) => r.reportedBy?.id === currentUser.id).length;
  }, [risks, currentUser]);

  const myMessagesCount = useMemo(() => {
    if (!currentUser) return 0;
    return messages.filter((m) => m.senderId === currentUser.id).length;
  }, [messages, currentUser]);

  if (!currentUser) return null;

  const isDirty =
    name !== (currentUser.name || '') ||
    phone !== (currentUser.phone || '') ||
    extension !== (currentUser.extension || '') ||
    department !== (currentUser.department || '') ||
    branch !== (currentUser.branch || '') ||
    area !== (currentUser.area || '') ||
    bio !== (currentUser.bio || '') ||
    profileImage !== (currentUser.profileImage || null);

  // Compress, preview, and immediately persist uploaded image to LocalStorage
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
      bio,
      profileImage,
    });
    if (ok) {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    }
  };

  const inputClass =
    'w-full bg-white border border-slate-200/90 rounded-lg px-3.5 py-2.5 text-[13px] text-slate-900 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition';

  return (
    <div className="max-w-4xl mx-auto pb-16 pt-2">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
            Account Settings
          </span>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            Staff Profile
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Manage your directory identity, contact channels, and profile photo.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {savedNotice && (
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-3 py-1.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Changes saved</span>
            </span>
          )}
          {isDirty && !savedNotice && (
            <span className="inline-flex items-center space-x-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200/80 px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              <span>Unsaved changes</span>
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="divide-y divide-slate-200/80">
        
        {/* ============================================================== */}
        {/* 1. IDENTITY & PHOTO                                            */}
        {/* ============================================================== */}
        <section className="py-5 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="md:col-span-4 space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Profile Photo & Identity</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your photo appears across the Staff Messenger, directory cards, and workspace header.
            </p>
          </div>

          <div className="md:col-span-8 bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
              
              {/* Avatar + Name Summary */}
              <div className="flex items-center space-x-3.5 sm:space-x-4 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-100 text-slate-800 font-semibold text-lg sm:text-xl flex items-center justify-center ring-1 ring-slate-900/10 overflow-hidden">
                    {profileImage ? (
                      <img src={profileImage} alt={name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{currentUser.avatar || 'EE'}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs flex items-center justify-center transition"
                    title="Upload photo"
                  >
                    <Camera className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {name || currentUser.name}
                    </h3>
                    <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      {currentUser.staffId}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{currentUser.role}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {myRisksCount} {myRisksCount === 1 ? 'risk' : 'risks'} logged · {myMessagesCount}{' '}
                    {myMessagesCount === 1 ? 'message' : 'messages'} sent
                  </p>
                </div>
              </div>

              {/* Photo Actions */}
              <div className="flex items-center space-x-2 w-full sm:w-auto shrink-0">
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
                  className="flex-1 sm:flex-none justify-center px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-medium shadow-2xs transition"
                >
                  {isProcessingImg ? 'Uploading...' : profileImage ? 'Change photo' : 'Upload photo'}
                </button>
                {profileImage && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="p-2 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition"
                    title="Remove photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 2. PERSONAL & CONTACT DETAILS                                  */}
        {/* ============================================================== */}
        <section className="py-5 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="md:col-span-4 space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Personal Details</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your display name and direct contact channels for internal coordination.
            </p>
          </div>

          <div className="md:col-span-8 bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-700 block">Corporate email</label>
                  <span className="inline-flex items-center space-x-1 text-[10px] font-medium text-slate-400">
                    <Lock className="w-2.5 h-2.5" />
                    <span>Managed</span>
                  </span>
                </div>
                <input
                  type="text"
                  disabled
                  value={currentUser.email}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-lg px-3.5 py-2.5 text-[13px] text-slate-500 font-mono cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Phone number</label>
                <input
                  type="text"
                  placeholder="+234 803 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Internal extension</label>
                <input
                  type="text"
                  placeholder="ext. 4012 · Floor 3"
                  value={extension}
                  onChange={(e) => setExtension(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 3. ORGANIZATIONAL PLACEMENT                                    */}
        {/* ============================================================== */}
        <section className="py-5 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="md:col-span-4 space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Organizational Placement</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your operational department, commercial branch, and regional jurisdiction.
            </p>
          </div>

          <div className="md:col-span-8 bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700 block">Department / Unit</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Branch location</label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 block">Area / Regional hub</label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 4. BIOGRAPHY                                                   */}
        {/* ============================================================== */}
        <section className="py-5 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="md:col-span-4 space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">About</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              A short summary of your operational focus, certifications, or responsibilities.
            </p>
          </div>

          <div className="md:col-span-8 bg-white rounded-xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-2">
            <textarea
              rows={4}
              maxLength={280}
              placeholder="Write a brief overview of your role and responsibilities..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full bg-white border border-slate-200/90 rounded-lg p-3.5 text-[13px] text-slate-900 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 resize-none transition"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Visible to colleagues in Staff Messenger</span>
              <span className="font-mono">{bio.length} / 280</span>
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* FOOTER ACTION BAR                                              */}
        {/* ============================================================== */}
        <div className="pt-5 sm:pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Staff ID and official role are system-managed.
          </span>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            {isDirty && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition flex items-center space-x-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            )}

            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2.5 sm:py-2 bg-slate-900 hover:bg-slate-800 active:bg-black text-white text-xs font-semibold rounded-lg shadow-xs transition"
            >
              Save changes
            </button>
          </div>
        </div>

      </form>
    </div>
  );
}
