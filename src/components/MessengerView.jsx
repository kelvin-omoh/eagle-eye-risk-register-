import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp, isMessageUnreadForUser, getUserIdentifierSet } from '../context/AppContext';
import { 
  MessageSquare, 
  Send, 
  Search, 
  Users, 
  Hash, 
  ShieldCheck, 
  AlertTriangle, 
  Building2, 
  Paperclip, 
  CheckCheck, 
  Sparkles, 
  X, 
  Megaphone, 
  Info, 
  Lock,
  Plus,
  Eye,
  ChevronRight,
  Mail,
  MapPin,
  Briefcase,
  ArrowLeft,
  ArrowUpDown
} from 'lucide-react';

export default function MessengerView({ defaultActiveId = null, defaultRiskRef = null }) {
  const { 
    currentUser, 
    users = [], 
    risks = [], 
    messages = [], 
    channels = [], 
    sendMessage, 
    createChannel,
    markConversationAsRead 
  } = useApp();

  // Permission check: only delegated/authorized Audit & Compliance personnel can create channels
  const canCreateChannel = Boolean(currentUser?.canReviewAndPublish);

  // Active chat target: channel id or colleague user id
  const [activeChatId, setActiveChatId] = useState(() => defaultActiveId || channels[0]?.id || 'channel-all-staff');
  const [sidebarTab, setSidebarTab] = useState('inbox'); // 'inbox' | 'directory'
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('all');
  const [directorySort, setDirectorySort] = useState('az'); // 'az' | 'za'

  // Composer state
  const [inputText, setInputText] = useState('');
  const [attachedRisk, setAttachedRisk] = useState(() => {
    if (defaultRiskRef) {
      const found = risks.find((r) => r.id === defaultRiskRef);
      if (found) {
        return {
          id: found.id,
          title: found.title,
          category: found.category,
          riskLevel: found.riskLevel || 'High',
          score: found.riskScore || 15,
        };
      }
    }
    return null;
  });

  const [isRiskPickerOpen, setIsRiskPickerOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [riskPickerSearch, setRiskPickerSearch] = useState('');
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [inspectingRisk, setInspectingRisk] = useState(null);

  // Create Channel Modal State (Authorized/Delegated Only)
  const [isCreateChannelOpen, setIsCreateChannelOpen] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelCategory, setNewChannelCategory] = useState('Risk & Audit');
  const [newChannelDesc, setNewChannelDesc] = useState('');

  const messageFeedRef = useRef(null);
  const shouldScrollToLatestRef = useRef(false);
  const wasAtLatestRef = useRef(false);

  const scrollFeedToTop = () => {
    shouldScrollToLatestRef.current = false;
    wasAtLatestRef.current = false;
    messageFeedRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const scrollFeedToLatest = (behavior = 'smooth') => {
    const feed = messageFeedRef.current;
    if (!feed) return;
    feed.scrollTo({ top: feed.scrollHeight, behavior });
    wasAtLatestRef.current = true;
  };

  const openConversation = (conversationId) => {
    setActiveChatId(conversationId);
    setIsMobileChatOpen(true);
    setSearchQuery('');
    scrollFeedToTop();
  };

  useEffect(() => {
    scrollFeedToTop();
  }, [activeChatId]);

  useEffect(() => {
    if (activeChatId && currentUser) {
      markConversationAsRead(activeChatId);
    }
  }, [activeChatId, messages.length, currentUser]);

  // Active channel or colleague resolution
  const activeChannel = useMemo(() => {
    return channels.find((c) => c.id === activeChatId) || null;
  }, [channels, activeChatId]);

  const activeColleague = useMemo(() => {
    if (activeChannel) return null;
    return users.find((u) => u.id === activeChatId) || null;
  }, [users, activeChatId, activeChannel]);

  // Messages in current conversation
  const currentMessages = useMemo(() => {
    if (!currentUser) return [];
    if (activeChannel) {
      return messages.filter((m) => m.channelId === activeChannel.id);
    }
    if (activeColleague) {
      return messages.filter((m) => {
        const isFromMeToHim = m.senderId === currentUser.id && m.recipientId === activeColleague.id;
        const isFromHimToMe = m.senderId === activeColleague.id && m.recipientId === currentUser.id;
        return isFromMeToHim || isFromHimToMe;
      });
    }
    return [];
  }, [messages, activeChannel, activeColleague, currentUser]);

  useEffect(() => {
    if (shouldScrollToLatestRef.current || wasAtLatestRef.current) {
      scrollFeedToLatest('smooth');
      shouldScrollToLatestRef.current = false;
    }
  }, [activeChatId, currentMessages.length]);

  // All colleagues excluding current user
  const allColleagues = useMemo(() => {
    if (!currentUser) return users;
    return users.filter((u) => u.id !== currentUser.id);
  }, [users, currentUser]);

  // Filtered and sorted colleagues for directory & search
  const filteredColleagues = useMemo(() => {
    const list = allColleagues.filter((colleague) => {
      if (selectedBranchFilter !== 'all') {
        const cBranch = (colleague.branch || '').toLowerCase();
        if (!cBranch.includes(selectedBranchFilter.toLowerCase())) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          colleague.name?.toLowerCase().includes(q) ||
          colleague.staffId?.toLowerCase().includes(q) ||
          colleague.role?.toLowerCase().includes(q) ||
          colleague.branch?.toLowerCase().includes(q) ||
          colleague.department?.toLowerCase().includes(q) ||
          colleague.email?.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const nameA = (a.name || '').trim();
      const nameB = (b.name || '').trim();
      return directorySort === 'za'
        ? nameB.localeCompare(nameA, undefined, { sensitivity: 'base' })
        : nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });
  }, [allColleagues, selectedBranchFilter, searchQuery, directorySort]);

  // Filtered channels by search
  const filteredChannels = useMemo(() => {
    if (!searchQuery.trim()) return channels;
    const q = searchQuery.toLowerCase();
    return channels.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.displayName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [channels, searchQuery]);

  // Active DM conversations strictly involving currentUser
  const dmConversations = useMemo(() => {
    if (!currentUser) return [];
    const myIds = getUserIdentifierSet(currentUser);
    const map = new Map();

    messages.forEach((m) => {
      if (m.channelId) return;
      let otherUserId = null;
      if (myIds.includes(String(m.senderId))) otherUserId = m.recipientId;
      else if (myIds.includes(String(m.recipientId))) otherUserId = m.senderId;

      if (!otherUserId || myIds.includes(String(otherUserId))) return;
      const otherUser = users.find((u) => getUserIdentifierSet(u).includes(String(otherUserId)));
      if (!otherUser) return;

      const mapKey = otherUser.id;
      const existing = map.get(mapKey);
      const isUnread = isMessageUnreadForUser(m, currentUser);

      if (!existing) {
        map.set(mapKey, { user: otherUser, lastMessage: m, unreadCount: isUnread ? 1 : 0 });
      } else {
        if (new Date(m.timestamp) > new Date(existing.lastMessage.timestamp)) {
          existing.lastMessage = m;
        }
        if (isUnread) existing.unreadCount += 1;
      }
    });

    let list = Array.from(map.values()).sort(
      (a, b) => new Date(b.lastMessage.timestamp) - new Date(a.lastMessage.timestamp)
    );

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        ({ user }) =>
          user.name?.toLowerCase().includes(q) ||
          user.role?.toLowerCase().includes(q) ||
          user.branch?.toLowerCase().includes(q)
      );
    }

    return list;
  }, [messages, currentUser, users, searchQuery]);

  // Channel unread counts strictly scoped to currentUser
  const channelUnreadCounts = useMemo(() => {
    const counts = {};
    if (!currentUser) return counts;
    channels.forEach((ch) => {
      counts[ch.id] = messages.filter(
        (m) => m.channelId === ch.id && isMessageUnreadForUser(m, currentUser)
      ).length;
    });
    return counts;
  }, [channels, messages, currentUser]);

  // Filterable risks for attachment
  const filterableRisks = useMemo(() => {
    if (!riskPickerSearch.trim()) return risks.slice(0, 8);
    const q = riskPickerSearch.toLowerCase();
    return risks
      .filter(
        (r) =>
          r.id?.toLowerCase().includes(q) ||
          r.title?.toLowerCase().includes(q) ||
          r.category?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [risks, riskPickerSearch]);

  // Send message (Exact user message, zero auto-response)
  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !attachedRisk) return;

    shouldScrollToLatestRef.current = true;
    sendMessage({
      channelId: activeChannel ? activeChannel.id : null,
      recipientId: activeColleague ? activeColleague.id : null,
      content: inputText.trim() || `Referencing risk report ${attachedRisk?.id}`,
      riskRefId: attachedRisk ? attachedRisk.id : null,
      riskSnippet: attachedRisk || null,
    });

    setInputText('');
    setAttachedRisk(null);
    setIsRiskPickerOpen(false);
    setIsTemplatesOpen(false);
  };

  // Create channel submit
  const handleCreateChannelSubmit = (e) => {
    e.preventDefault();
    const created = createChannel({
      displayName: newChannelName,
      description: newChannelDesc,
      category: newChannelCategory,
      icon: newChannelCategory === 'Risk & Audit' ? 'AlertTriangle' : newChannelCategory === 'Compliance' ? 'ShieldCheck' : 'Hash',
    });

    if (created) {
      setNewChannelName('');
      setNewChannelDesc('');
      setIsCreateChannelOpen(false);
      openConversation(created.id);
      setSidebarTab('inbox');
    }
  };

  const renderChannelIcon = (iconName, className = 'w-4 h-4') => {
    switch (iconName) {
      case 'Megaphone':
        return <Megaphone className={className} />;
      case 'AlertTriangle':
        return <AlertTriangle className={className} />;
      case 'Building2':
        return <Building2 className={className} />;
      case 'ShieldCheck':
        return <ShieldCheck className={className} />;
      default:
        return <Hash className={className} />;
    }
  };

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups = [];
    let currentDate = null;
    let currentBatch = [];

    currentMessages.forEach((m) => {
      const msgDate = new Date(m.timestamp).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

      if (msgDate !== currentDate) {
        if (currentBatch.length > 0) groups.push({ date: currentDate, items: currentBatch });
        currentDate = msgDate;
        currentBatch = [m];
      } else {
        currentBatch.push(m);
      }
    });

    if (currentBatch.length > 0) groups.push({ date: currentDate, items: currentBatch });
    return groups;
  }, [currentMessages]);

  const slugPreview = newChannelName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return (
    <div className="flex flex-col md:flex-row h-[calc(100dvh-5.25rem)] min-h-[20rem] md:h-[calc(100dvh-7.5rem)] md:min-h-0 bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden text-xs">
      
      {/* ============================================================== */}
      {/* 1. LEFT WORKSPACE RAIL                                         */}
      {/* ============================================================== */}
      <aside className={`${isMobileChatOpen ? 'hidden' : 'flex'} md:flex w-full md:w-64 lg:w-72 xl:w-80 border-r border-slate-200/80 bg-[#F9FAFB] flex-col shrink-0 min-h-0 md:min-h-0`}>
        
        {/* Rail Header */}
        <div className="p-4 bg-white border-b border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shadow-xs">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 tracking-tight leading-none">Enterprise Comms</h2>
                <p className="text-[10px] text-slate-500 mt-1 font-medium">
                  {allColleagues.length + 1} Active Staff • Direct & Channels
                </p>
              </div>
            </div>

            {canCreateChannel && (
              <button
                onClick={() => setIsCreateChannelOpen(true)}
                className="w-7 h-7 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center shadow-xs transition"
                title="Create New Channel (Authorized / Delegated Staff Only)"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={sidebarTab === 'directory' ? 'Search staff by name, branch, role...' : 'Search channels or messages...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100/80 border border-slate-200/70 rounded-xl pl-8 pr-7 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Clean 2-Tab Segmented Switcher */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSidebarTab('inbox')}
              className={`py-1.5 rounded-lg text-[11px] font-semibold transition flex items-center justify-center space-x-1.5 ${
                sidebarTab === 'inbox'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Inbox</span>
            </button>
            <button
              onClick={() => setSidebarTab('directory')}
              className={`py-1.5 rounded-lg text-[11px] font-semibold transition flex items-center justify-center space-x-1.5 ${
                sidebarTab === 'directory'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>All Staff ({allColleagues.length})</span>
            </button>
          </div>
        </div>

        {/* Rail Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
          
          {sidebarTab === 'directory' ? (
            /* PEOPLE / ORGANIZATION DIRECTORY */
            <div className="space-y-3">
              <div className="px-1 flex items-center space-x-1.5">
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-[11px] text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="all">All Locations (Head Office & 12 Branches)</option>
                  <option value="Head Office">Head Office, Victoria Island</option>
                  <option value="Ikeja">Ikeja Commercial Branch</option>
                  <option value="Lekki">Lekki Phase 1 Branch</option>
                  <option value="Abuja">Abuja Branches (CBD & Wuse II)</option>
                  <option value="Port Harcourt">Port Harcourt Hub</option>
                  <option value="Kano">Kano Bompai Branch</option>
                  <option value="Ibadan">Ibadan Dugbe Branch</option>
                  <option value="Enugu">Enugu Independence Layout</option>
                  <option value="Benin">Benin City Ring Road</option>
                  <option value="Calabar">Calabar Marina Branch</option>
                </select>

                <button
                  type="button"
                  onClick={() => setDirectorySort((prev) => (prev === 'az' ? 'za' : 'az'))}
                  className="shrink-0 bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 text-slate-700 rounded-xl px-2.5 py-2 text-[11px] font-semibold flex items-center space-x-1 transition"
                  title={directorySort === 'az' ? 'Sorted A–Z (click for Z–A)' : 'Sorted Z–A (click for A–Z)'}
                >
                  <ArrowUpDown className="w-3 h-3 text-emerald-600" />
                  <span>{directorySort === 'az' ? 'A–Z' : 'Z–A'}</span>
                </button>
              </div>

              <div className="space-y-1">
                {filteredColleagues.length === 0 ? (
                  <div className="text-center py-10 px-4 text-slate-400">
                    <Users className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs font-medium text-slate-500">No staff members match your filter</p>
                  </div>
                ) : (
                  filteredColleagues.map((colleague) => {
                    const isSelected = activeChatId === colleague.id;
                    return (
                      <button
                        key={colleague.id}
                        onClick={() => openConversation(colleague.id)}
                        className={`w-full text-left p-2.5 rounded-xl transition flex items-center space-x-3 group ${
                          isSelected
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'hover:bg-white hover:shadow-2xs text-slate-700 border border-transparent hover:border-slate-200/70'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <div
                            className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center overflow-hidden ${
                              isSelected ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {colleague.profileImage ? (
                              <img src={colleague.profileImage} alt={colleague.name} className="w-full h-full object-cover" />
                            ) : (
                              colleague.avatar || colleague.name.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white absolute bottom-0 right-0"></span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className={`font-semibold text-xs truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                              {colleague.name}
                            </span>
                            <ChevronRight className={`w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition ${isSelected ? 'text-emerald-300 opacity-100' : 'text-slate-400'}`} />
                          </div>
                          <p className={`text-[10px] font-medium truncate mt-0.5 ${isSelected ? 'text-emerald-300' : 'text-emerald-700'}`}>
                            {colleague.role}
                          </p>
                          <p className={`text-[10px] truncate ${isSelected ? 'text-slate-400' : 'text-slate-400'}`}>
                            {colleague.branch || 'Head Office'}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* INBOX: CHANNELS + DIRECT MESSAGES */
            <>
              {/* Channels Group */}
              <div className="space-y-1">
                <div className="px-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Channels
                  </span>
                  {canCreateChannel ? (
                    <button
                      onClick={() => setIsCreateChannelOpen(true)}
                      className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New</span>
                    </button>
                  ) : (
                    <span
                      title="Only Audit/Compliance Heads & delegated staff can create channels"
                      className="text-[9px] text-slate-400 flex items-center space-x-0.5"
                    >
                      <Lock className="w-2.5 h-2.5" />
                      <span>Managed</span>
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  {filteredChannels.map((channel) => {
                    const isSelected = activeChatId === channel.id;
                    const unread = channelUnreadCounts[channel.id] || 0;

                    return (
                      <button
                        key={channel.id}
                        onClick={() => openConversation(channel.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-xl transition flex items-center justify-between group ${
                          isSelected
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'hover:bg-slate-200/60 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-200/70 text-slate-500'
                            }`}
                          >
                            {renderChannelIcon(channel.icon, 'w-3.5 h-3.5')}
                          </span>
                          <span className={`text-xs truncate ${isSelected ? 'font-semibold text-white' : 'font-medium text-slate-700'}`}>
                            {channel.name}
                          </span>
                        </div>

                        {unread > 0 && (
                          <span className="bg-emerald-500 text-white text-[10px] font-bold font-mono px-1.5 py-0.2 rounded-full shrink-0">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Messages Group */}
              <div className="space-y-1">
                <div className="px-2.5 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Direct Messages
                  </span>
                  <button
                    onClick={() => setSidebarTab('directory')}
                    className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Message Staff</span>
                  </button>
                </div>

                {dmConversations.length === 0 ? (
                  <div className="mx-2 p-4 bg-white rounded-xl border border-dashed border-slate-200 text-center space-y-2">
                    <p className="text-[11px] text-slate-500">No direct messages yet.</p>
                    <button
                      onClick={() => setSidebarTab('directory')}
                      className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 underline"
                    >
                      Browse All Staff
                    </button>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {dmConversations.map(({ user: colleague, lastMessage, unreadCount }) => {
                      const isSelected = activeChatId === colleague.id;
                      const timeStr = new Date(lastMessage.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <button
                          key={colleague.id}
                          onClick={() => openConversation(colleague.id)}
                          className={`w-full text-left p-2.5 rounded-xl transition flex items-start space-x-2.5 group ${
                            isSelected
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'hover:bg-white hover:shadow-2xs text-slate-700'
                          }`}
                        >
                          <div className="relative shrink-0 mt-0.5">
                            <div
                              className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center overflow-hidden ${
                                isSelected ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-emerald-400'
                              }`}
                            >
                              {colleague.profileImage ? (
                                <img src={colleague.profileImage} alt={colleague.name} className="w-full h-full object-cover" />
                              ) : (
                                colleague.avatar || colleague.name.slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white absolute bottom-0 right-0"></span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className={`font-semibold text-xs truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                                {colleague.name}
                              </span>
                              <span className={`text-[9px] shrink-0 ml-1 ${isSelected ? 'text-slate-400' : 'text-slate-400'}`}>
                                {timeStr}
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-0.5">
                              <p className={`text-[11px] truncate ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                                {lastMessage.senderId === currentUser?.id ? 'You: ' : ''}
                                {lastMessage.content}
                              </p>
                              {unreadCount > 0 && (
                                <span className="bg-emerald-500 text-white text-[9px] font-bold font-mono px-1.5 py-0.2 rounded-full shrink-0 ml-1.5">
                                  {unreadCount}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

        </div>

        {/* Active Identity Footer */}
        <div className="p-3 border-t border-slate-200/80 bg-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-emerald-400 font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
              {currentUser?.profileImage ? (
                <img src={currentUser.profileImage} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                currentUser?.avatar || 'EE'
              )}
            </div>
            <div className="min-w-0">
              <p className="font-bold text-slate-900 text-xs truncate leading-tight">{currentUser?.name}</p>
              <p className="text-[10px] text-slate-500 truncate mt-0.5">{currentUser?.role}</p>
            </div>
          </div>
          <span className="w-2 h-2 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20 shrink-0" title="Online"></span>
        </div>

      </aside>

      {/* ============================================================== */}
      {/* 2. CENTER CONVERSATION CANVAS                                  */}
      {/* ============================================================== */}
      <main className={`${isMobileChatOpen ? 'flex' : 'hidden'} md:flex flex-1 flex-col min-w-0 min-h-0 bg-[#F8FAFC]`}>
        
        {/* Conversation Top Bar */}
        <header className="h-16 min-h-16 px-3 sm:px-6 bg-white border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsMobileChatOpen(false)}
            aria-label="Back to conversations"
            className="md:hidden shrink-0 p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          {activeChannel ? (
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center shrink-0">
                {renderChannelIcon(activeChannel.icon, 'w-4 h-4')}
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h1 className="text-sm font-bold text-slate-900 truncate">#{activeChannel.name}</h1>
                  <span className="text-[10px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full border border-slate-200/70">
                    <span className="hidden sm:inline">{activeChannel.category}</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{activeChannel.description}</p>
              </div>
            </div>
          ) : activeColleague ? (
            <div className="flex items-center space-x-3 min-w-0">
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center overflow-hidden">
                  {activeColleague.profileImage ? (
                    <img src={activeColleague.profileImage} alt={activeColleague.name} className="w-full h-full object-cover" />
                  ) : (
                    activeColleague.avatar || activeColleague.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white absolute bottom-0 right-0"></span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <h1 className="text-sm font-bold text-slate-900 truncate">{activeColleague.name}</h1>
                  <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                    <span className="hidden sm:inline">{activeColleague.role}</span>
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {activeColleague.branch || 'Head Office'} • {activeColleague.department || 'Operations'}
                </p>
              </div>
            </div>
          ) : (
            <span className="text-xs font-semibold text-slate-500">Select a conversation</span>
          )}

          <button
            onClick={() => setIsInfoOpen(!isInfoOpen)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center space-x-1.5 shrink-0 ${
              isInfoOpen
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{activeChannel ? 'Channel Info' : 'Staff Dossier'}</span>
          </button>
        </header>

        {/* Message Feed */}
        <div
          ref={messageFeedRef}
          onScroll={(event) => {
            const feed = event.currentTarget;
            wasAtLatestRef.current =
              feed.scrollHeight - feed.scrollTop - feed.clientHeight <= 48;
          }}
          className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3 sm:py-5 space-y-6"
        >
          {currentMessages.length === 0 ? (
            <div className="max-w-md mx-auto my-14 text-center p-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {activeChannel ? `Welcome to #${activeChannel.name}` : `Direct Message with ${activeColleague?.name}`}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                {activeChannel
                  ? activeChannel.description
                  : `Send a direct message to ${activeColleague?.name} (${activeColleague?.role}). Messages are delivered directly to their personal inbox with zero automated replies.`}
              </p>
            </div>
          ) : (
            groupedMessages.map((group) => (
              <div key={group.date} className="space-y-4">
                
                {/* Floating Date Pill */}
                <div className="flex items-center justify-center">
                  <span className="px-3 py-1 bg-white border border-slate-200/80 shadow-2xs text-slate-500 font-semibold text-[10px] rounded-full">
                    {group.date}
                  </span>
                </div>

                {/* Messages */}
                {group.items.map((msg) => {
                  const isMine = msg.senderId === currentUser?.id;
                  const timeFormatted = new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  const riskSeverity = msg.riskSnippet?.riskLevel || 'Medium';
                  const riskAccent =
                    riskSeverity === 'Critical'
                      ? 'border-l-rose-500'
                      : riskSeverity === 'High'
                      ? 'border-l-amber-500'
                      : 'border-l-emerald-500';

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end space-x-2 max-w-[88%] sm:max-w-[75%] ${
                        isMine ? 'ml-auto flex-row-reverse space-x-reverse' : 'mr-auto'
                      }`}
                    >
                      {!isMine && (() => {
                        const senderUser = users.find((u) => u.id === msg.senderId);
                        return (
                          <div className="w-7 h-7 rounded-full bg-slate-800 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mb-1 overflow-hidden">
                            {senderUser?.profileImage ? (
                              <img src={senderUser.profileImage} alt={msg.senderName} className="w-full h-full object-cover" />
                            ) : (
                              msg.senderAvatar || msg.senderName.slice(0, 2).toUpperCase()
                            )}
                          </div>
                        );
                      })()}

                      <div className={`space-y-1 ${isMine ? 'items-end' : 'items-start'}`}>
                        {!isMine && (
                          <div className="flex items-center space-x-1.5 px-1">
                            <span className="font-bold text-slate-800 text-[11px]">{msg.senderName}</span>
                            <span className="text-[10px] text-slate-400">{msg.senderRole}</span>
                          </div>
                        )}

                        <div
                          className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                            isMine
                              ? 'bg-emerald-600 text-white rounded-br-xs shadow-sm'
                              : 'bg-white text-slate-800 border border-slate-200/90 rounded-bl-xs shadow-2xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.content}</p>

                          {/* Embedded Risk Reference Card */}
                          {(msg.riskSnippet || msg.riskRefId) && (
                            <div
                              className={`mt-2.5 p-3 rounded-xl border border-l-4 ${riskAccent} text-left ${
                                isMine
                                  ? 'bg-emerald-700/70 border-emerald-500/50 text-white'
                                  : 'bg-slate-50 border-slate-200 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span
                                  className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded ${
                                    isMine ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-800'
                                  }`}
                                >
                                  {msg.riskRefId || msg.riskSnippet?.id}
                                </span>
                                <span className="text-[9px] font-bold uppercase tracking-wider opacity-85">
                                  {riskSeverity}
                                </span>
                              </div>

                              <h4 className="font-bold text-[11px] line-clamp-1">
                                {msg.riskSnippet?.title || 'Referenced Risk Report'}
                              </h4>

                              <div className="mt-1.5 flex items-center justify-between text-[10px]">
                                <span className="opacity-75 truncate pr-2">
                                  {msg.riskSnippet?.category || 'Central Register'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetId = msg.riskRefId || msg.riskSnippet?.id;
                                    const fullRisk = risks.find((r) => r.id === targetId);
                                    if (fullRisk) setInspectingRisk(fullRisk);
                                  }}
                                  className={`font-semibold underline flex items-center space-x-1 shrink-0 ${
                                    isMine ? 'text-white hover:text-emerald-100' : 'text-emerald-700 hover:text-emerald-800'
                                  }`}
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>Inspect</span>
                                </button>
                              </div>
                            </div>
                          )}

                          <div
                            className={`flex items-center justify-end space-x-1 text-[9px] mt-1 ${
                              isMine ? 'text-emerald-100/80' : 'text-slate-400'
                            }`}
                          >
                            <span>{timeFormatted}</span>
                            {isMine && <CheckCheck className="w-3 h-3" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Elevated Message Composer */}
        <div className="p-2.5 sm:p-4 bg-white border-t border-slate-200/80 shrink-0">
          <form
            onSubmit={handleSendMessage}
            className="bg-slate-50 border border-slate-200/90 focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/15 rounded-2xl p-2 sm:p-2.5 transition-all"
          >
            {/* Attached Risk Pill */}
            {attachedRisk && (
              <div className="mb-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="font-mono font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded text-[10px]">
                    {attachedRisk.id}
                  </span>
                  <span className="font-semibold text-slate-800 truncate">{attachedRisk.title}</span>
                  <span className="text-[10px] text-emerald-700 font-medium shrink-0">
                    • {attachedRisk.riskLevel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedRisk(null)}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <input
              type="text"
              placeholder={
                activeChannel
                  ? `Message #${activeChannel.name}...`
                  : `Write a direct message to ${activeColleague?.name || 'colleague'}...`
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onFocus={(event) => {
                const input = event.currentTarget;
                setTimeout(() => {
                  input.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
                }, 150);
              }}
              className="w-full bg-transparent px-2 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
            />

            {/* Composer Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-1 border-t border-slate-200/60">
              <div className="flex items-center space-x-1 sm:space-x-1.5 relative">
                
                {/* Attach Risk Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsRiskPickerOpen(!isRiskPickerOpen);
                    setIsTemplatesOpen(false);
                  }}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1.5 ${
                    attachedRisk || isRiskPickerOpen
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Tag Risk</span>
                </button>

                {/* Quick Templates Popover Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    setIsTemplatesOpen(!isTemplatesOpen);
                    setIsRiskPickerOpen(false);
                  }}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center space-x-1.5 ${
                    isTemplatesOpen ? 'bg-amber-100 text-amber-800' : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Templates</span>
                </button>

                {/* Risk Picker Popover */}
                {isRiskPickerOpen && (
                  <div className="fixed inset-x-3 bottom-24 sm:absolute sm:inset-auto sm:bottom-10 sm:left-0 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <span className="font-bold text-slate-900">Tag a Risk Report</span>
                      <button type="button" onClick={() => setIsRiskPickerOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="mt-2 relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                      <input
                        type="text"
                        placeholder="Search by Ref ID or title..."
                        value={riskPickerSearch}
                        onChange={(e) => setRiskPickerSearch(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
                      {filterableRisks.map((risk) => (
                        <button
                          key={risk.id}
                          type="button"
                          onClick={() => {
                            setAttachedRisk({
                              id: risk.id,
                              title: risk.title,
                              category: risk.category,
                              riskLevel: risk.riskLevel || 'High',
                              score: risk.riskScore || 15,
                            });
                            setIsRiskPickerOpen(false);
                            setRiskPickerSearch('');
                          }}
                          className="w-full text-left p-2 hover:bg-slate-50 rounded-xl transition flex items-center justify-between"
                        >
                          <div className="min-w-0 pr-2">
                            <span className="font-mono font-bold text-[10px] text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                              {risk.id}
                            </span>
                            <p className="text-[11px] font-semibold text-slate-800 truncate mt-1">{risk.title}</p>
                          </div>
                          <span className="text-[10px] font-bold text-slate-600 shrink-0">{risk.riskLevel || 'Medium'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Templates Popover */}
                {isTemplatesOpen && (
                  <div className="fixed inset-x-3 bottom-24 sm:absolute sm:inset-auto sm:bottom-10 sm:left-20 sm:w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-2 z-50 space-y-1">
                    <div className="px-2 py-1 flex items-center justify-between border-b border-slate-100">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Quick Templates</span>
                      <button type="button" onClick={() => setIsTemplatesOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    {[
                      'Could you please verify the mitigation progress for this branch?',
                      'Surprise branch cash and vault inspection scheduled for next week.',
                      'Please upload the root cause analysis and evidentiary documents.',
                      'Urgent operational hazard identified. Requesting immediate audit review.',
                    ].map((tpl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setInputText(tpl);
                          setIsTemplatesOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-[11px] text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 rounded-lg transition"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={!inputText.trim() && !attachedRisk}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition flex items-center space-x-1.5 ${
                  inputText.trim() || attachedRisk
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </div>

      </main>

      {/* ============================================================== */}
      {/* 3. RIGHT CONTEXT DRAWER (STAFF DOSSIER OR CHANNEL GOVERNANCE)  */}
      {/* ============================================================== */}
      {isInfoOpen && (activeColleague || activeChannel) && (
        <>
          <div
            onClick={() => setIsInfoOpen(false)}
            className="fixed inset-0 bg-slate-950/35 z-30 xl:hidden"
          />
          <aside className="fixed inset-y-0 right-0 z-40 w-[88vw] max-w-[300px] sm:w-72 border-l border-slate-200/80 bg-white flex flex-col shrink-0 p-5 space-y-5 overflow-y-auto shadow-2xl xl:static xl:shadow-none xl:w-72">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900 text-xs">
              {activeChannel ? 'Channel Governance' : 'Staff Dossier'}
            </span>
            <button onClick={() => setIsInfoOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeColleague ? (
            <>
              <div className="text-center space-y-2">
                <div className="w-16 h-16 rounded-full bg-slate-900 text-white font-black text-lg flex items-center justify-center mx-auto shadow-md overflow-hidden">
                  {activeColleague.profileImage ? (
                    <img src={activeColleague.profileImage} alt={activeColleague.name} className="w-full h-full object-cover" />
                  ) : (
                    activeColleague.avatar || activeColleague.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{activeColleague.name}</h3>
                  <p className="text-xs font-semibold text-emerald-700">{activeColleague.role}</p>
                  <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full inline-block mt-1">
                    {activeColleague.staffId}
                  </span>
                </div>
              </div>

              {activeColleague.bio && (
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/70 text-[11px] text-slate-600 leading-relaxed">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">About</span>
                  {activeColleague.bio}
                </div>
              )}

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-3 text-[11px]">
                <div className="flex items-start space-x-2.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Department</span>
                    <span className="font-semibold text-slate-800">{activeColleague.department || 'Operations'}</span>
                  </div>
                </div>
                <div className="flex items-start space-x-2.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block">Branch & Area</span>
                    <span className="font-semibold text-slate-800">
                      {activeColleague.branch || 'Head Office'} ({activeColleague.area || 'HQ'})
                    </span>
                  </div>
                </div>
                <div className="flex items-start space-x-2.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 block">Corporate Email</span>
                    <span className="font-mono text-slate-700 break-all">{activeColleague.email}</span>
                  </div>
                </div>
                {(activeColleague.phone || activeColleague.extension) && (
                  <div className="pt-2 border-t border-slate-200/60 space-y-1">
                    {activeColleague.phone && (
                      <p className="text-slate-700 font-mono text-[10px]">Tel: {activeColleague.phone}</p>
                    )}
                    {activeColleague.extension && (
                      <p className="text-slate-500 text-[10px]">Desk: {activeColleague.extension}</p>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/70 space-y-2">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-sm">#{activeChannel.name}</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{activeChannel.description}</p>
                <div className="pt-2 border-t border-slate-200/60 text-[10px] text-slate-500 space-y-1">
                  <p>Category: <strong className="text-slate-700">{activeChannel.category}</strong></p>
                  {activeChannel.createdBy && (
                    <p>Created by: <strong className="text-slate-700">{activeChannel.createdBy}</strong></p>
                  )}
                </div>
              </div>

              <div className="p-3.5 bg-slate-900 text-slate-200 rounded-2xl space-y-1.5 text-[11px]">
                <div className="flex items-center space-x-1.5 text-emerald-400 font-bold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Channel Governance</span>
                </div>
                <p className="text-slate-400 leading-relaxed text-[10px]">
                  Channel creation is strictly restricted to Audit Heads, Compliance Heads, and staff delegated with edit/review authority. All staff may participate in discussions.
                </p>
              </div>
            </div>
          )}
        </aside>
        </>
      )}

      {/* ============================================================== */}
      {/* 4. MODAL: CREATE NEW CHANNEL (DELEGATED / AUTHORIZED ONLY)     */}
      {/* ============================================================== */}
      {isCreateChannelOpen && canCreateChannel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md max-h-[90dvh] overflow-y-auto">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Hash className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold">Create Enterprise Channel</h3>
              </div>
              <button
                onClick={() => setIsCreateChannelOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateChannelSubmit} className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-emerald-50 border border-emerald-200/80 rounded-xl text-[11px] text-emerald-900 flex items-start space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Authorized as <strong>{currentUser?.role}</strong>. New channels are immediately visible to all staff across the organization.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Channel Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q4 Audit Taskforce"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
                {slugPreview && (
                  <p className="text-[10px] text-slate-400 font-mono">
                    Channel handle: <strong className="text-emerald-700">#{slugPreview}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Governance Category</label>
                <select
                  value={newChannelCategory}
                  onChange={(e) => setNewChannelCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                >
                  <option value="Risk & Audit">Risk & Audit</option>
                  <option value="Compliance">Compliance</option>
                  <option value="Operations">Operations</option>
                  <option value="General">General</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">Purpose & Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the focus of this channel..."
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateChannelOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-sm transition"
                >
                  Create Channel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 5. MODAL: INSPECT RISK DETAILS DIRECTLY FROM MESSENGER         */}
      {/* ============================================================== */}
      {inspectingRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90dvh] overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                  {inspectingRisk.id}
                </span>
                <span className="text-slate-400 text-xs">•</span>
                <span className="text-xs text-slate-300 font-medium">{inspectingRisk.category}</span>
              </div>
              <button onClick={() => setInspectingRisk(null)} className="text-slate-400 hover:text-white p-1 rounded transition">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <h2 className="text-sm font-bold text-slate-900 leading-snug">{inspectingRisk.title}</h2>
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Likelihood</span>
                  <span className="text-xs font-bold text-slate-800">{inspectingRisk.likelihood || 2} / 5</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Impact</span>
                  <span className="text-xs font-bold text-slate-800">{inspectingRisk.impact || 2} / 5</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block">Severity</span>
                  <span className="text-xs font-bold text-slate-900">
                    {inspectingRisk.riskLevel || 'Medium'} ({inspectingRisk.riskScore || 4})
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Description</span>
                <p className="text-slate-700 leading-relaxed mt-1 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                  {inspectingRisk.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                <span className="text-slate-500">Date Logged: {inspectingRisk.dateIdentified}</span>
                <span className="font-mono font-semibold text-slate-700">
                  Exp: {inspectingRisk.estimatedFinancialExposure || 'N/A'}
                </span>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button
                onClick={() => setInspectingRisk(null)}
                className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
