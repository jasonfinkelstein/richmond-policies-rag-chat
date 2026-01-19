
interface Thread {
    id: string
    title: string
    created_at: string
    updated_at: string
}

interface SidebarProps {
    threads: Thread[]
    currentThreadId: string | null
    onThreadSelect: (id: string) => void
    onNewChat: () => void
    onSearch: (query: string) => void
    searchQuery: string
    isCollapsed: boolean
    onToggle: () => void
    onDelete: (id: string, e: React.MouseEvent) => void
}

export default function Sidebar({
    threads,
    currentThreadId,
    onThreadSelect,
    onNewChat,
    onSearch,
    searchQuery,
    isCollapsed,
    onToggle,
    onDelete,
}: SidebarProps) {
    return (
        <div className={`bg-[var(--bg-secondary)] flex flex-col h-full border-r border-[var(--border-color)] transition-all duration-300 ease-in-out ${isCollapsed ? 'w-0 opacity-0 pointer-events-none' : 'w-64 opacity-100'}`}>
            <div className="flex items-center justify-between p-3">
                <button
                    onClick={onNewChat}
                    className="flex-1 py-3 px-4 rounded-lg bg-transparent border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors flex items-center gap-3 overflow-hidden whitespace-nowrap"
                >
                    <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span className="font-medium">New chat</span>
                </button>
                <button
                    onClick={onToggle}
                    className="ml-2 p-2 rounded-lg hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] transition-colors"
                    title="Close sidebar"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7" />
                    </svg>
                </button>
            </div>

            {/* Search */}
            <div className="px-3 pb-3">
                <div className="relative">
                    <input
                        type="text"
                        placeholder="Search chats"
                        value={searchQuery}
                        onChange={(e) => onSearch(e.target.value)}
                        className="w-full py-2 px-4 pl-10 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-gray-500"
                    />
                    <svg className="w-5 h-5 absolute left-3 top-2.5 text-[var(--text-secondary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
            </div>

            {/* Thread List */}
            <div className="flex-1 overflow-y-auto px-3">
                {threads.map((thread) => (
                    <button
                        key={thread.id}
                        onClick={() => onThreadSelect(thread.id)}
                        className={`w-full text-left py-3 px-3 rounded-lg mb-1 transition-all duration-200 group relative ${currentThreadId === thread.id
                            ? 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                            }`}
                    >
                        <div className="flex items-center gap-3 pr-8">
                            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            <span className="truncate text-sm">{thread.title}</span>
                        </div>

                        <button
                            onClick={(e) => onDelete(thread.id, e)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Delete chat"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                        </button>
                    </button>
                ))}
            </div>
        </div>
    )
}
