import { useState, useMemo } from 'react'

// Component to render formatted Markdown text
function FormattedMarkdown({ content }) {
  if (!content) return null

  // Split lines to process markdown headers, bullet points, and inline elements
  const lines = content.split('\n')

  return (
    <div className="space-y-2 text-gray-300 leading-relaxed">
      {lines.map((line, idx) => {
        let trimmed = line.trim()
        if (!trimmed) return <div key={idx} className="h-2" />

        // Convert ### or ## Headers
        if (trimmed.startsWith('#')) {
          const headerText = trimmed.replace(/^#+\s*/, '')
          return (
            <h4 key={idx} className="text-lg font-bold text-orange-400 mt-4 mb-2">
              {formatInlineMarkdown(headerText)}
            </h4>
          )
        }

        // Convert - or * Bullet points
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const bulletText = trimmed.substring(2)
          return (
            <div key={idx} className="flex items-start gap-2.5 ml-2 my-1">
              <span className="text-orange-500 font-bold mt-1">•</span>
              <div className="flex-1">{formatInlineMarkdown(bulletText)}</div>
            </div>
          )
        }

        // Standard Paragraph
        return (
          <p key={idx} className="my-1">
            {formatInlineMarkdown(line)}
          </p>
        )
      })}
    </div>
  )
}

// Helper function to format bold and inline code segments
function formatInlineMarkdown(text) {
  // Regex to split by **bold** and `code`
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g)

  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-orange-300 font-semibold">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="bg-neutral-900 border border-orange-500/30 text-orange-400 font-mono px-2 py-0.5 rounded text-sm mx-0.5">
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

// Tree node component for File Explorer
function TreeNode({ node, onSelectFile, selectedPath, expandedPaths, toggleExpand }) {
  const isExpanded = expandedPaths[node.path]
  const isSelected = selectedPath === node.path

  if (node.type === 'tree') {
    return (
      <div className="select-none">
        <div
          onClick={() => toggleExpand(node.path)}
          className="flex items-center gap-2 py-1.5 px-2 hover:bg-neutral-800/60 rounded cursor-pointer text-sm text-gray-300 font-medium transition-colors"
          style={{ paddingLeft: `${node.depth * 16 + 8}px` }}
        >
          <span className="text-xs text-orange-400 font-mono w-4">{isExpanded ? '▼' : '▶'}</span>
          <svg className="w-4 h-4 text-orange-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>
          <span className="truncate">{node.name}</span>
        </div>
        {isExpanded && node.children && (
          <div>
            {node.children.map((childNode) => (
              <TreeNode
                key={childNode.path}
                node={childNode}
                onSelectFile={onSelectFile}
                selectedPath={selectedPath}
                expandedPaths={expandedPaths}
                toggleExpand={toggleExpand}
              />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      onClick={() => onSelectFile(node)}
      className={`flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer text-sm transition-colors ${
        isSelected
          ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40 font-semibold'
          : 'hover:bg-neutral-800/60 text-gray-400 hover:text-gray-200'
      }`}
      style={{ paddingLeft: `${node.depth * 16 + 24}px` }}
    >
      <svg className="w-4 h-4 text-gray-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
      <span className="truncate">{node.name}</span>
    </div>
  )
}

function App() {
  const API_BASE_URL = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://127.0.0.1:8000' 
    : ''

  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  
  // Tab state
  const [activeTab, setActiveTab] = useState('overview')

  // QA state
  const [question, setQuestion] = useState('')
  const [qaLoading, setQaLoading] = useState(false)
  const [qaResult, setQaResult] = useState(null)
  const [qaError, setQaError] = useState(null)

  // File Explorer state
  const [selectedFile, setSelectedFile] = useState(null)
  const [expandedPaths, setExpandedPaths] = useState({})

  // Helper to construct nested folder tree from flat list
  const fileTreeData = useMemo(() => {
    if (!result || !result.tree) return []

    const root = []
    const map = {}

    // Sort items so folders come first, then files alphabetically
    const sortedTree = [...result.tree].sort((a, b) => {
      if (a.type === b.type) return a.path.localeCompare(b.path)
      return a.type === 'tree' ? -1 : 1
    })

    sortedTree.forEach((item) => {
      const parts = item.path.split('/')
      const name = parts[parts.length - 1]
      const depth = parts.length - 1

      const node = {
        name,
        path: item.path,
        type: item.type,
        depth,
        children: item.type === 'tree' ? [] : null,
        size: item.size
      }

      map[item.path] = node

      if (parts.length === 1) {
        root.push(node)
      } else {
        const parentPath = parts.slice(0, parts.length - 1).join('/')
        if (map[parentPath] && map[parentPath].children) {
          map[parentPath].children.push(node)
        } else {
          root.push(node)
        }
      }
    })

    return root
  }, [result])

  const toggleExpand = (path) => {
    setExpandedPaths((prev) => ({
      ...prev,
      [path]: !prev[path]
    }))
  }

  const handleAnalyze = async (input) => {
    let targetUrl = url
    
    // Support triggering from preset buttons
    if (typeof input === 'string') {
      targetUrl = input
      setUrl(input)
    } else if (input && input.preventDefault) {
      input.preventDefault()
    }

    if (!targetUrl) return

    setLoading(true)
    setError(null)
    setResult(null)
    setQaResult(null)

    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ github_url: targetUrl }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to analyze repository')
      }

      const data = await response.json()
      setResult(data)
      setActiveTab('overview')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAskQuestion = async (e) => {
    e.preventDefault()
    if (!question || !url) return

    setQaLoading(true)
    setQaError(null)
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/qa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ github_url: url, question }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to get answer')
      }

      const data = await response.json()
      setQaResult(data)
    } catch (err) {
      setQaError(err.message)
    } finally {
      setQaLoading(false)
    }
  }

  const exportReportAsPDF = () => {
    if (!result) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>RepoLens Report - ${result.metadata.full_name}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              color: #111827;
              line-height: 1.6;
              padding: 40px;
              max-width: 800px;
              margin: 0 auto;
            }
            .header {
              border-bottom: 3px solid #f97316;
              padding-bottom: 20px;
              margin-bottom: 30px;
              display: flex;
              justify-content: space-between;
              align-items: center;
            }
            .title {
              font-size: 28px;
              font-weight: 800;
              color: #0c0c0e;
              margin: 0;
            }
            .subtitle {
              color: #f97316;
              font-size: 14px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .section {
              margin-bottom: 30px;
              background: #f9fafb;
              border: 1px solid #e5e7eb;
              border-radius: 12px;
              padding: 20px;
            }
            .section-title {
              font-size: 18px;
              font-weight: 700;
              color: #f97316;
              border-bottom: 1px solid #e5e7eb;
              padding-bottom: 8px;
              margin-top: 0;
              margin-bottom: 14px;
            }
            .grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 15px;
            }
            .card {
              background: #ffffff;
              padding: 12px 16px;
              border-radius: 8px;
              border: 1px solid #e5e7eb;
            }
            .card-label {
              font-size: 11px;
              text-transform: uppercase;
              color: #6b7280;
              font-weight: 600;
            }
            .card-value {
              font-size: 16px;
              font-weight: 700;
              color: #111827;
            }
            .score-badge {
              display: inline-block;
              background: #f97316;
              color: #ffffff;
              font-weight: 800;
              padding: 6px 16px;
              border-radius: 20px;
              font-size: 16px;
            }
            .footer {
              text-align: center;
              font-size: 12px;
              color: #9ca3af;
              margin-top: 40px;
              border-top: 1px solid #e5e7eb;
              padding-top: 20px;
            }
            ul {
              padding-left: 20px;
              margin: 0;
            }
            li {
              margin-bottom: 6px;
            }
            @media print {
              body { padding: 0; }
              .section { break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="subtitle">RepoLens Intelligence Report</div>
              <h1 class="title">${result.metadata.full_name}</h1>
            </div>
            <div>
              <span class="score-badge">Score: ${result.skillpatch?.overall_score || 0}/100</span>
            </div>
          </div>

          <div class="section">
            <h2 class="section-title">Repository Overview</h2>
            <p><strong>Description:</strong> ${result.metadata.description || 'N/A'}</p>
            <div class="grid">
              <div class="card">
                <div class="card-label">Primary Language</div>
                <div class="card-value">${result.metadata.language || 'N/A'}</div>
              </div>
              <div class="card">
                <div class="card-label">Stars</div>
                <div class="card-value">${result.metadata.stars ? result.metadata.stars.toLocaleString() : '0'} Stars</div>
              </div>
              <div class="card">
                <div class="card-label">Total Files</div>
                <div class="card-value">${result.tree_count}</div>
              </div>
              <div class="card">
                <div class="card-label">Difficulty Level</div>
                <div class="card-value">${result.ai_summary?.difficultyLevel || 'Intermediate'}</div>
              </div>
            </div>
          </div>

          <div class="section">
            <h2 class="section-title">AI Summary & Architecture</h2>
            <p>${result.ai_summary?.summary || 'No summary available.'}</p>
            <p><strong>Structure:</strong> ${result.ai_summary?.architecture?.structureDescription || result.ai_summary?.architecture || 'N/A'}</p>
            <p><strong>Data Flow:</strong> ${result.ai_summary?.architecture?.dataFlow || 'N/A'}</p>
          </div>

          <div class="section">
            <h2 class="section-title">SkillPatch Audit Health</h2>
            <p><strong>Certification Status:</strong> ${result.skillpatch?.badge_awarded || 'Evaluated'}</p>
            <div class="grid">
              <div class="card">
                <div class="card-label">Architecture</div>
                <div class="card-value">${result.skillpatch?.scores?.architecture || 0}/100</div>
              </div>
              <div class="card">
                <div class="card-label">Documentation</div>
                <div class="card-value">${result.skillpatch?.scores?.documentation || 0}/100</div>
              </div>
              <div class="card">
                <div class="card-label">Maintainability</div>
                <div class="card-value">${result.skillpatch?.scores?.maintainability || 0}/100</div>
              </div>
              <div class="card">
                <div class="card-label">Dependency Health</div>
                <div class="card-value">${result.skillpatch?.scores?.dependency_health || 0}/100</div>
              </div>
            </div>
          </div>

          ${result.ai_summary?.interviewQuestions?.length > 0 ? `
            <div class="section">
              <h2 class="section-title">Student Interview Questions</h2>
              <ul>
                ${result.ai_summary.interviewQuestions.map(iq => `
                  <li>
                    <strong>Q: ${iq.question}</strong><br/>
                    <span style="color: #4b5563;">Hint: ${iq.hint}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          ` : ''}

          <div class="footer">
            Generated by <strong>RepoLens</strong> — LatentCode & SkillPatch Engine (BuildSprint 2026)
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `

    printWindow.document.write(htmlContent)
    printWindow.document.close()
  }

  const presets = [
    { name: 'FastAPI (Python)', url: 'https://github.com/fastapi/fastapi' },
    { name: 'React (JavaScript)', url: 'https://github.com/facebook/react' },
    { name: 'Flask (Python)', url: 'https://github.com/pallets/flask' }
  ]

  return (
    <div className="min-h-screen bg-neutral-950 text-gray-100 flex flex-col font-sans p-4 md:p-8">
      <header className="mb-8 text-center mt-4 flex flex-col items-center justify-center">
        <div className="flex items-center justify-center gap-4 mb-3">
          <img src="/logo.png" className="w-12 h-12 rounded-xl border border-orange-500/40 shadow-lg shadow-orange-500/20" alt="LatentCode Logo" />
          <h1 className="text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-orange-500 to-red-600 tracking-tight">
            RepoLens
          </h1>
        </div>
        <p className="text-gray-400 text-lg">AI-powered GitHub repository intelligence</p>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto flex flex-col items-center">
        
        {/* Quick Demo Presets */}
        <div className="flex flex-wrap justify-center items-center gap-3 mb-6 w-full max-w-3xl">
          <span className="text-gray-500 text-sm font-medium mr-2">Quick Try:</span>
          {presets.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleAnalyze(preset.url)}
              disabled={loading}
              className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 border border-orange-500/30 rounded-full text-sm font-medium transition-colors flex items-center gap-2 text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:border-orange-500/60"
            >
              {preset.name}
            </button>
          ))}
        </div>

        <form onSubmit={handleAnalyze} className="w-full max-w-3xl flex flex-col sm:flex-row gap-4 mb-10">
          <input
            type="url"
            placeholder="Paste GitHub repository URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 px-5 py-4 rounded-xl bg-neutral-900 border border-neutral-800 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/50 text-lg transition-all shadow-inner"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-4 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg transition-all whitespace-nowrap flex items-center justify-center min-w-[200px] shadow-lg shadow-orange-600/20"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Scanning...
              </span>
            ) : (
              'Analyze Repo'
            )}
          </button>
        </form>

        {error && (
          <div className="w-full p-4 rounded-xl bg-red-900/30 border border-red-800 text-red-300 mb-8 flex items-center gap-3 animate-in fade-in">
            <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            {error}
          </div>
        )}

        {result && (
          <div className="w-full bg-neutral-900/50 border border-neutral-800 rounded-2xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-8 duration-700">
            
            {/* Header Metadata */}
            <div className="p-6 md:p-8 border-b border-neutral-800 bg-neutral-900">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-6">
                <div className="flex-1 min-w-0">
                  <h2 className="text-3xl font-bold text-white flex items-center gap-3 truncate">
                    <svg className="w-8 h-8 shrink-0 text-orange-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                    <span className="truncate">{result.metadata.full_name}</span>
                  </h2>
                  <p className="text-gray-400 mt-2 text-lg line-clamp-2">{result.metadata.description}</p>
                </div>
                <div className="flex flex-wrap lg:flex-nowrap gap-4 shrink-0">
                  <div className="bg-neutral-800 px-4 py-2 rounded-lg border border-neutral-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold">Stars</span>
                    <span className="text-xl font-bold text-yellow-500">{result.metadata.stars ? result.metadata.stars.toLocaleString() : '0'} Stars</span>
                  </div>
                  <div className="bg-neutral-800 px-4 py-2 rounded-lg border border-neutral-700 flex flex-col items-center min-w-[80px]">
                    <span className="text-gray-400 text-xs uppercase tracking-wider font-semibold">Lang</span>
                    <span className="text-xl font-bold text-orange-400">{result.metadata.language || 'N/A'}</span>
                  </div>
                  <button
                    onClick={exportReportAsPDF}
                    className="flex items-center gap-2 px-4 py-2 bg-orange-600/20 hover:bg-orange-600/30 text-orange-400 border border-orange-500/30 rounded-lg font-medium transition-colors ml-auto lg:ml-0 h-[62px]"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                    Export Intelligence Report (PDF)
                  </button>
                </div>
              </div>
            </div>

            <div className="flex border-b border-neutral-800 overflow-x-auto no-scrollbar">
              <button 
                onClick={() => setActiveTab('overview')}
                className={`px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'overview' ? 'text-orange-500 border-b-2 border-orange-500 bg-orange-900/10' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                Overview & AI
              </button>
              <button 
                onClick={() => setActiveTab('student')}
                className={`px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'student' ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-900/10' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>
                Student & Interview Prep
              </button>
              <button 
                onClick={() => setActiveTab('explorer')}
                className={`px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'explorer' ? 'text-orange-400 border-b-2 border-orange-400 bg-orange-900/10' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>
                File Explorer
              </button>
              <button 
                onClick={() => setActiveTab('skillpatch')}
                className={`px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'skillpatch' ? 'text-red-500 border-b-2 border-red-500 bg-red-900/10' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path></svg>
                SkillPatch Audit
              </button>
              <button 
                onClick={() => setActiveTab('qa')}
                className={`px-6 py-4 font-medium text-sm whitespace-nowrap transition-colors flex gap-2 items-center ${activeTab === 'qa' ? 'text-yellow-500 border-b-2 border-yellow-500 bg-yellow-900/10' : 'text-gray-400 hover:text-gray-200'}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                Ask RepoLens
              </button>
            </div>

            {/* Tab Content */}
            <div className="p-6 md:p-8">
              
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="flex justify-between items-center bg-neutral-900 border border-neutral-800 rounded-xl p-6">
                    <h3 className="text-2xl font-bold text-white flex items-center gap-3">
                      <span className="bg-orange-500/20 text-orange-400 p-2 rounded-lg">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      </span>
                      Project Overview
                    </h3>
                    <div className={`px-4 py-1.5 rounded-full border text-sm font-bold uppercase tracking-wider
                      ${result.ai_summary?.difficultyLevel === 'Beginner' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                       result.ai_summary?.difficultyLevel === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                       'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                      {result.ai_summary?.difficultyLevel || 'Intermediate'}
                    </div>
                  </div>

                  <div className="bg-neutral-800/50 rounded-xl p-6 border border-neutral-700/50">
                    <h4 className="text-xl font-semibold mb-4 text-orange-400">Deep Summary</h4>
                    <FormattedMarkdown content={result.ai_summary?.summary} />
                  </div>

                  {/* Tech Stack Chips */}
                  <div className="bg-neutral-800/30 rounded-xl p-6 border border-neutral-700/50">
                    <h4 className="text-xl font-semibold mb-6 text-white">Tech Stack Analysis</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                       {result.ai_summary?.techStack && Object.entries(result.ai_summary.techStack).map(([category, techs]) => (
                         <div key={category}>
                           <h5 className="text-sm text-gray-400 uppercase tracking-wider font-semibold mb-3">{category}</h5>
                           <div className="flex flex-wrap gap-2">
                             {techs && techs.length > 0 ? techs.map((tech, i) => (
                               <span key={i} className="bg-neutral-900 border border-neutral-700 text-gray-300 px-3 py-1 rounded-md text-sm">{tech}</span>
                             )) : <span className="text-gray-500 text-sm italic">None detected</span>}
                           </div>
                         </div>
                       ))}
                    </div>
                  </div>

                  {/* Features Grid */}
                  <div className="bg-neutral-800/30 rounded-xl p-6 border border-neutral-700/50">
                    <h4 className="text-xl font-semibold mb-6 text-white">Key Features</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {result.ai_summary?.features?.map((feature, i) => (
                        <div key={i} className="bg-neutral-900 p-4 rounded-lg border border-neutral-800">
                          <h5 className="font-bold text-orange-400 mb-2">{feature.title}</h5>
                          <p className="text-gray-400 text-sm">{feature.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* System Architecture Flow Diagram */}
                  <div className="bg-neutral-800/30 rounded-xl p-8 border border-neutral-700/50">
                    <h3 className="text-xl font-semibold mb-8 text-center text-orange-400">System Architecture & Data Flow</h3>
                    
                    <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-6 relative">
                      
                      {/* Node 1 */}
                      <div className="bg-orange-900/20 border border-orange-500/30 p-5 rounded-2xl w-56 text-center shadow-[0_0_15px_rgba(249,115,22,0.1)] relative z-10">
                        <div className="bg-orange-500/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                          <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        </div>
                        <div className="text-orange-300 font-bold mb-1 text-lg">Entry Point</div>
                        <div className="text-xs text-gray-400 font-medium">Routes, Main scripts, App UI</div>
                      </div>

                      {/* Arrow 1 */}
                      <svg className="w-8 h-8 text-neutral-600 rotate-90 md:rotate-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>

                      {/* Node 2 */}
                      <div className="bg-red-900/20 border border-red-500/30 p-5 rounded-2xl w-56 text-center shadow-[0_0_15px_rgba(239,68,68,0.1)] relative z-10">
                        <div className="bg-red-500/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                          <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                        </div>
                        <div className="text-red-300 font-bold mb-1 text-lg">Business Logic</div>
                        <div className="text-xs text-gray-400 font-medium">Services, Controllers, Models</div>
                      </div>

                      {/* Arrow 2 */}
                      <svg className="w-8 h-8 text-neutral-600 rotate-90 md:rotate-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>

                      {/* Node 3 */}
                      <div className="bg-yellow-900/20 border border-yellow-500/30 p-5 rounded-2xl w-56 text-center shadow-[0_0_15px_rgba(234,179,8,0.1)] relative z-10">
                         <div className="bg-yellow-500/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                          <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"></path></svg>
                        </div>
                        <div className="text-yellow-300 font-bold mb-1 text-lg">Dependencies</div>
                        <div className="text-xs text-gray-400 font-medium">Databases, Manifests, Configs</div>
                      </div>

                    </div>
                  </div>
                  
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-neutral-800/50 rounded-xl p-6 border border-neutral-700/50">
                      <h3 className="text-xl font-semibold mb-4 text-orange-400">Structural Overview</h3>
                      <FormattedMarkdown content={result.ai_summary?.architecture?.structureDescription || result.ai_summary?.architecture} />
                    </div>
                    
                    <div className="bg-neutral-800/50 rounded-xl p-6 border border-neutral-700/50">
                      <h3 className="text-xl font-semibold mb-4 text-orange-400">Data Flow</h3>
                      <FormattedMarkdown content={result.ai_summary?.architecture?.dataFlow || 'Data flow description not available.'} />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {result.ai_summary?.missingComponents?.length > 0 && (
                      <div className="bg-neutral-800/30 rounded-xl p-6 border border-neutral-700/50">
                        <h3 className="text-lg font-semibold mb-4 text-red-400 flex items-center gap-2">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                           Missing Components
                        </h3>
                        <ul className="list-disc pl-5 space-y-2 text-gray-300">
                          {result.ai_summary.missingComponents.map((comp, idx) => (
                            <li key={idx}>{comp}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {result.ai_summary?.improvementSuggestions?.length > 0 && (
                       <div className="bg-neutral-800/30 rounded-xl p-6 border border-neutral-700/50">
                        <h3 className="text-lg font-semibold mb-4 text-green-400 flex items-center gap-2">
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                           Improvement Suggestions
                        </h3>
                        <ul className="space-y-4">
                          {result.ai_summary.improvementSuggestions.map((sugg, idx) => (
                             <li key={idx} className="bg-neutral-900 p-3 rounded-lg border border-neutral-800">
                               <div className="text-green-400 font-semibold text-sm mb-1">{sugg.area}</div>
                               <div className="text-gray-300 text-sm">{sugg.suggestion}</div>
                             </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STUDENT TAB */}
              {activeTab === 'student' && (
                <div className="space-y-8 animate-in fade-in duration-500">
                  <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 rounded-xl p-8 border border-blue-500/30">
                    <h3 className="text-2xl font-bold text-white mb-3 flex items-center gap-3">
                      <span className="bg-blue-500/20 text-blue-400 p-2 rounded-lg">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>
                      </span>
                      Interview & Learning Hub
                    </h3>
                    <p className="text-blue-200 text-lg">Use this repository to prepare for technical interviews and level up your skills.</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <div>
                      <h4 className="text-xl font-semibold mb-6 text-blue-400 flex items-center gap-2">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        Mock Interview Questions
                      </h4>
                      <div className="space-y-4">
                        {result.ai_summary?.interviewQuestions?.map((iq, idx) => (
                           <details key={idx} className="group bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden cursor-pointer">
                             <summary className="p-4 font-semibold text-gray-200 flex justify-between items-center outline-none">
                               {iq.question}
                               <span className="text-blue-500 group-open:rotate-180 transition-transform">
                                 <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                               </span>
                             </summary>
                             <div className="p-4 pt-0 border-t border-neutral-800 bg-neutral-800/30">
                               <div className="mb-3">
                                 <span className="text-xs font-bold uppercase tracking-wider text-yellow-500 mb-1 block">Hint</span>
                                 <p className="text-gray-400 text-sm italic">{iq.hint}</p>
                               </div>
                               {iq.answer && (
                                 <div>
                                   <span className="text-xs font-bold uppercase tracking-wider text-green-500 mb-1 block">Expected Answer</span>
                                   <p className="text-gray-300 text-sm">{iq.answer}</p>
                                 </div>
                               )}
                             </div>
                           </details>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xl font-semibold mb-6 text-purple-400 flex items-center gap-2">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                        Learning Roadmap
                      </h4>
                      <div className="bg-neutral-900 rounded-xl border border-neutral-800 p-6 relative">
                        <div className="absolute left-6 top-8 bottom-8 w-px bg-neutral-700"></div>
                        <ul className="space-y-6 relative z-10">
                          {result.ai_summary?.learningRecommendations?.map((rec, idx) => (
                             <li key={idx} className="flex gap-4">
                               <div className="w-3 h-3 rounded-full bg-purple-500 mt-1.5 shrink-0 shadow-[0_0_8px_rgba(168,85,247,0.6)]"></div>
                               <p className="text-gray-300 font-medium">{rec}</p>
                             </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* EXPLORER TAB */}
              {activeTab === 'explorer' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-500">
                  {/* File Tree Panel */}
                  <div className="lg:col-span-1 bg-neutral-900 rounded-xl border border-neutral-800 p-4 max-h-[600px] overflow-y-auto custom-scrollbar">
                    <h3 className="text-base font-semibold mb-4 text-orange-400 flex items-center gap-2 pb-3 border-b border-neutral-800">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path></svg>
                      Repository Explorer
                    </h3>
                    <div className="space-y-1">
                      {fileTreeData && fileTreeData.length > 0 ? (
                        fileTreeData.map((node) => (
                          <TreeNode
                            key={node.path}
                            node={node}
                            onSelectFile={setSelectedFile}
                            selectedPath={selectedFile?.path}
                            expandedPaths={expandedPaths}
                            toggleExpand={toggleExpand}
                          />
                        ))
                      ) : (
                        <div className="p-4 text-gray-500 italic text-center">No files found.</div>
                      )}
                    </div>
                  </div>

                  {/* File Inspector Panel */}
                  <div className="lg:col-span-2 bg-neutral-900 rounded-xl border border-neutral-800 p-6 flex flex-col justify-between">
                    {selectedFile ? (
                      <div>
                        <div className="flex items-center justify-between pb-4 border-b border-neutral-800 mb-6">
                          <div>
                            <span className="text-xs font-semibold uppercase tracking-wider text-orange-500 mb-1 block">Selected File</span>
                            <h4 className="text-xl font-mono font-bold text-white break-all">{selectedFile.name}</h4>
                          </div>
                          <span className="bg-neutral-800 border border-neutral-700 px-3 py-1 rounded text-xs font-mono text-gray-400">
                            {selectedFile.size ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'N/A'}
                          </span>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Full Path</span>
                            <div className="bg-neutral-950 p-3 rounded-lg border border-neutral-800 font-mono text-sm text-orange-300 break-all">
                              {selectedFile.path}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-neutral-800/50 p-4 rounded-lg border border-neutral-700/50">
                              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">File Extension</span>
                              <span className="text-lg font-mono font-bold text-white">
                                {selectedFile.name.includes('.') ? `.${selectedFile.name.split('.').pop()}` : 'None'}
                              </span>
                            </div>

                            <div className="bg-neutral-800/50 p-4 rounded-lg border border-neutral-700/50">
                              <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-1">Category</span>
                              <span className="text-lg font-bold text-orange-400">
                                {selectedFile.name.endsWith('.py') || selectedFile.name.endsWith('.js') || selectedFile.name.endsWith('.ts') || selectedFile.name.endsWith('.jsx') ? 'Source Code' :
                                 selectedFile.name.endsWith('.md') || selectedFile.name.endsWith('.txt') ? 'Documentation' :
                                 selectedFile.name.endsWith('.json') || selectedFile.name.endsWith('.yml') || selectedFile.name.endsWith('.env') ? 'Configuration' : 'Asset / Static'}
                              </span>
                            </div>
                          </div>

                          <div className="bg-neutral-800/30 p-4 rounded-lg border border-neutral-700/50">
                            <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider block mb-2">Importance Tag</span>
                            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              result.entry_points?.includes(selectedFile.path)
                                ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                                : 'bg-neutral-800 text-gray-400 border border-neutral-700'
                            }`}>
                              {result.entry_points?.includes(selectedFile.path) ? 'Key Entry Point' : 'Standard Component'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-8">
                        <svg className="w-16 h-16 text-neutral-700 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                        <h4 className="text-lg font-semibold text-gray-300 mb-1">No File Selected</h4>
                        <p className="text-gray-500 text-sm max-w-sm">Click on any file in the directory tree on the left to inspect its parameters and details.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SKILLPATCH TAB */}
              {activeTab === 'skillpatch' && result.skillpatch && (
                <div className="animate-in fade-in duration-500">
                  <div className="flex flex-col md:flex-row gap-8 items-center mb-10 bg-neutral-800/30 p-8 rounded-2xl border border-neutral-700/50">
                    <div className="relative w-48 h-48 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="45" fill="none" stroke="#1f2937" strokeWidth="10" />
                        <circle cx="50" cy="50" r="45" fill="none" stroke={result.skillpatch.overall_score >= 70 ? '#10b981' : result.skillpatch.overall_score >= 50 ? '#f59e0b' : '#ef4444'} strokeWidth="10" strokeDasharray={`${result.skillpatch.overall_score * 2.827} 282.7`} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-5xl font-black text-white">{result.skillpatch.overall_score}</span>
                        <span className="text-xs text-gray-400 font-medium tracking-widest mt-1">SCORE</span>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        {result.skillpatch.badge_awarded === 'SkillPatch Certified' ? 'SkillPatch Certified' : 'Needs Improvement'}
                      </h3>
                      <p className="text-gray-400 text-lg">
                        Based on our automated code quality heuristics, this repository has an overall health score of {result.skillpatch.overall_score}/100.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
                    {[
                      { label: 'Architecture', score: result.skillpatch.scores.architecture, color: 'text-orange-400' },
                      { label: 'Documentation', score: result.skillpatch.scores.documentation, color: 'text-red-400' },
                      { label: 'Maintainability', score: result.skillpatch.scores.maintainability, color: 'text-yellow-400' },
                      { label: 'Dependencies', score: result.skillpatch.scores.dependency_health, color: 'text-orange-500' }
                    ].map((metric, i) => (
                      <div key={i} className="bg-neutral-900 p-5 rounded-xl border border-neutral-800 flex flex-col items-center text-center">
                        <span className="text-gray-400 text-sm font-medium mb-3">{metric.label}</span>
                        <span className={`text-4xl font-bold ${metric.color}`}>{metric.score}</span>
                        <div className="w-full bg-neutral-800 h-2 mt-4 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${metric.color.replace('text-', 'bg-')}`} style={{ width: `${metric.score}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <h4 className="text-xl font-semibold mb-4 text-white">Audit Findings</h4>
                    <div className="space-y-3">
                      {result.skillpatch.audit_findings.map((finding, idx) => (
                        <div key={idx} className="flex gap-3 bg-neutral-800/50 p-4 rounded-lg border border-neutral-700/50">
                          <svg className={`w-6 h-6 shrink-0 ${finding.includes('Excellent') || finding.includes('Good') ? 'text-green-500' : 'text-orange-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {finding.includes('Excellent') || finding.includes('Good') 
                              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
                            }
                          </svg>
                          <span className="text-gray-300">{finding}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* QA TAB */}
              {activeTab === 'qa' && (
                <div className="animate-in fade-in duration-500">
                  <div className="bg-neutral-800/30 p-6 md:p-8 rounded-2xl border border-neutral-700/50 mb-8 text-center">
                    <svg className="w-12 h-12 text-yellow-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                    <h3 className="text-2xl font-bold text-white mb-2">Ask RepoLens</h3>
                    <p className="text-gray-400">Ask any question about the architecture, setup, or code flow of this repository.</p>
                  </div>

                  <form onSubmit={handleAskQuestion} className="mb-8">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="e.g. How does authentication work? Where are the database models?"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        className="w-full pl-6 pr-32 py-4 rounded-xl bg-neutral-900 border border-neutral-700 focus:outline-none focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500/50 text-lg transition-all"
                        required
                      />
                      <button
                        type="submit"
                        disabled={qaLoading}
                        className="absolute right-2 top-2 bottom-2 px-6 rounded-lg bg-yellow-600 hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors text-neutral-950"
                      >
                        {qaLoading ? 'Thinking...' : 'Ask AI'}
                      </button>
                    </div>
                  </form>

                  {qaError && (
                    <div className="w-full p-4 rounded-xl bg-red-900/30 border border-red-800 text-red-300 mb-6">
                      {qaError}
                    </div>
                  )}

                  {qaResult && (
                    <div className="bg-neutral-900 rounded-xl border border-neutral-800 overflow-hidden shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="p-6 md:p-8 bg-neutral-800/20">
                        <FormattedMarkdown content={qaResult.answer} />
                      </div>
                      
                      {qaResult.relevant_files?.length > 0 && (
                        <div className="bg-neutral-900 p-6 border-t border-neutral-800">
                          <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Relevant Files</h4>
                          <div className="flex flex-wrap gap-2">
                            {qaResult.relevant_files.map((file, i) => (
                              <span key={i} className="px-3 py-1 bg-neutral-800 border border-neutral-700 rounded-md font-mono text-sm text-yellow-500 hover:border-yellow-500 hover:text-yellow-400 transition-colors cursor-default">
                                {file}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        )}
      </main>

      {/* Footer & Hackathon Badge */}
      <footer className="w-full text-center py-8 mt-12 border-t border-neutral-800/50">
        <p className="text-gray-500 flex items-center justify-center flex-wrap gap-2 text-sm font-medium">
          <svg className="w-5 h-5 text-orange-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd"></path></svg>
          Built for <span className="text-gray-300 font-bold mx-1">BuildSprint 2026</span> with 
          <span className="text-orange-400 font-semibold ml-1">LatentCode</span> &amp; <span className="text-red-500 font-semibold">SkillPatch</span>.
        </p>
      </footer>
    </div>
  )
}

export default App
