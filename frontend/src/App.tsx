import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import './index.css'

interface Thread {
  id: string
  title: string
  created_at: string
  updated_at: string
}

function App() {
  const [threads, setThreads] = useState<Thread[]>([])
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

  useEffect(() => {
    fetchThreads()
  }, [])

  const fetchThreads = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/threads')
      const data = await response.json()
      setThreads(data)

      // Auto-select first thread if none selected
      if (!currentThreadId && data.length > 0) {
        setCurrentThreadId(data[0].id)
      }
    } catch (error) {
      console.error('Error fetching threads:', error)
    }
  }

  const createNewThread = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/threads', {
        method: 'POST',
      })
      const newThread = await response.json()
      setThreads([newThread, ...threads])
      setCurrentThreadId(newThread.id)
    } catch (error) {
      console.error('Error creating thread:', error)
    }
  }

  const deleteThread = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation() // Prevent selecting the thread when clicking delete

    if (!confirm('Are you sure you want to delete this chat?')) return

    try {
      const response = await fetch(`http://localhost:5001/api/threads/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setThreads(threads.filter(t => t.id !== id))
        if (currentThreadId === id) {
          setCurrentThreadId(null)
        }
      }
    } catch (error) {
      console.error('Error deleting thread:', error)
    }
  }

  const handleSearch = async (query: string) => {
    setSearchQuery(query)
    if (!query.trim()) {
      fetchThreads()
      return
    }

    try {
      const response = await fetch(`http://localhost:5001/api/search?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      setThreads(data)
    } catch (error) {
      console.error('Error searching:', error)
    }
  }

  return (
    <div className="flex h-screen bg-[var(--bg-primary)] overflow-hidden">
      <div className={`transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-0' : 'w-64'}`}>
        <Sidebar
          threads={threads}
          currentThreadId={currentThreadId}
          onThreadSelect={setCurrentThreadId}
          onNewChat={createNewThread}
          onSearch={handleSearch}
          searchQuery={searchQuery}
          isCollapsed={isSidebarCollapsed}
          onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onDelete={deleteThread}
        />
      </div>
      <ChatArea
        threadId={currentThreadId}
        onThreadUpdate={fetchThreads}
        isSidebarCollapsed={isSidebarCollapsed}
        onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
    </div>
  )
}

export default App
