import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'

interface Message {
    role: 'user' | 'assistant'
    content: string
    timestamp: string
}

interface ChatAreaProps {
    threadId: string | null
    onThreadUpdate: () => void
    isSidebarCollapsed: boolean
    onToggleSidebar: () => void
}

export default function ChatArea({
    threadId,
    onThreadUpdate,
    isSidebarCollapsed,
    onToggleSidebar
}: ChatAreaProps) {
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (threadId) {
            fetchMessages()
        } else {
            setMessages([])
        }
    }, [threadId])

    useEffect(() => {
        scrollToBottom()
    }, [messages])

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }

    const fetchMessages = async () => {
        if (!threadId) return

        try {
            const response = await fetch(`http://localhost:5001/api/threads/${threadId}/messages`)
            const data = await response.json()
            setMessages(data)
        } catch (error) {
            console.error('Error fetching messages:', error)
        }
    }

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!input.trim() || !threadId || isLoading) return

        const userMessage: Message = {
            role: 'user',
            content: input,
            timestamp: new Date().toISOString(),
        }

        setMessages([...messages, userMessage])
        setInput('')
        setIsLoading(true)

        try {
            const response = await fetch('http://localhost:5001/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    thread_id: threadId,
                    message: input,
                }),
            })

            const data = await response.json()
            setMessages(prev => [...prev, data])
            onThreadUpdate()
        } catch (error) {
            console.error('Error sending message:', error)
        } finally {
            setIsLoading(false)
        }
    }

    if (!threadId) {
        return (
            <div className="flex-1 flex items-center justify-center text-[var(--text-secondary)]">
                <div className="text-center">
                    <h1 className="text-4xl font-semibold mb-2">University of Richmond Policies Chat Bot</h1>
                    <p>Select a chat or start a new one</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="border-b border-[var(--border-color)] p-4 flex items-center gap-4">
                {isSidebarCollapsed && (
                    <button
                        onClick={onToggleSidebar}
                        className="p-2 rounded-lg hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] transition-colors"
                        title="Open sidebar"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                        </svg>
                    </button>
                )}
                <h1 className="text-xl font-semibold">University of Richmond Policies Chat Bot</h1>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {messages.length === 0 && !isLoading && (
                    <div className="h-full flex flex-col items-center justify-center text-center px-4">
                        <div className="w-16 h-16 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center mb-6">
                            <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Welcome! How can I help you today?</h2>
                        <p className="text-[var(--text-secondary)] max-w-md mb-8">
                            I'm your University of Richmond Policy Assistant. You can ask me about academic regulations,
                            administrative policies, or student life guidelines.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
                            {[
                                "What is the grading policy?",
                                "How do I apply for a leave of absence?",
                                "Tell me about the campus safety policies.",
                                "What are the requirements for graduation?"
                            ].map((suggestion, i) => (
                                <button
                                    key={i}
                                    onClick={() => {
                                        setInput(suggestion);
                                    }}
                                    className="p-4 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] hover:border-blue-500 text-left transition-all hover:bg-[var(--bg-secondary)] group"
                                >
                                    <p className="text-sm font-medium group-hover:text-blue-500">{suggestion}</p>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {messages.map((message, index) => (
                    <div
                        key={index}
                        className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'
                            }`}
                    >
                        {message.role === 'assistant' && (
                            <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center flex-shrink-0">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                </svg>
                            </div>
                        )}
                        <div
                            className={`max-w-[70%] px-4 py-3 rounded-2xl ${message.role === 'user'
                                ? 'bg-blue-600 text-white'
                                : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
                                }`}
                        >
                            <div className="prose prose-invert max-w-none">
                                <ReactMarkdown>{message.content}</ReactMarkdown>
                            </div>
                        </div>
                        {message.role === 'user' && (
                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                        )}
                    </div>
                ))}
                {isLoading && (
                    <div className="flex gap-4">
                        <div className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center">
                            <svg className="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                        </div>
                        <div className="bg-[var(--bg-tertiary)] px-4 py-3 rounded-2xl flex items-center gap-1">
                            <span className="text-[var(--text-secondary)]">Thinking</span>
                            <span className="dot-flashing text-[var(--text-secondary)]">.</span>
                            <span className="dot-flashing text-[var(--text-secondary)]">.</span>
                            <span className="dot-flashing text-[var(--text-secondary)]">.</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="border-t border-[var(--border-color)] p-4">
                <form onSubmit={sendMessage} className="max-w-3xl mx-auto">
                    <div className="relative">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault()
                                    sendMessage(e)
                                }
                            }}
                            placeholder="Ask anything about University of Richmond policies..."
                            className="w-full px-4 py-3 pr-12 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--border-color)] text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none focus:border-gray-500 resize-none"
                            rows={1}
                            disabled={isLoading}
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || isLoading}
                            className="absolute right-3 bottom-3 p-2 rounded-lg bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
