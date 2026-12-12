import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { errorHandler } from '../utils/errorHandler'

const ScanResults: React.FC = () => {
    const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const [scan, setScan] = useState<any>(null)
    const [logs, setLogs] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [isAnalyzing, setIsAnalyzing] = useState(false)
    const autoReportRequestedRef = useRef(false)

    useEffect(() => {
        const fetchScanData = async () => {
            try {
                const [scanResponse, resultsResponse] = await Promise.all([
                    axios.get(`${VITE_API_BASE_URL}/scans/${id}`, {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('auth')}`
                        }
                    }),
                    axios.get(`${VITE_API_BASE_URL}/scans/${id}/results`, {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('auth')}`
                        }
                    })
                ])
                setScan(scanResponse.data)
                setLogs(resultsResponse.data.logs || [])
            } catch (err: any) {
                setError(errorHandler(err));
            } finally {
                setLoading(false)
            }
        }

        fetchScanData()
    }, [id, navigate])

    // Older completed scans may not have a report yet. Generate one automatically
    // when the page opens so the user never has to click "Analyze with AI".
    useEffect(() => {
        if (!scan || !id || scan.report_id || scan.status !== 'completed') return
        if (autoReportRequestedRef.current) return
        autoReportRequestedRef.current = true

        const generateReport = async () => {
            try {
                const response = await axios.post(
                    `${VITE_API_BASE_URL}/scans/${id}/report`,
                    {},
                    {
                        headers: {
                            'Authorization': `Bearer ${localStorage.getItem('auth')}`
                        }
                    }
                )
                const reportId = response.data?.report_id
                if (reportId) {
                    setScan((prev: any) => prev ? { ...prev, report_id: reportId } : prev)
                }
            } catch {
                // Keep the manual button available as a fallback.
                autoReportRequestedRef.current = false
            }
        }

        generateReport()
    }, [scan, id, VITE_API_BASE_URL])

    const analyzeScan = async () => {
        setIsAnalyzing(true)
        try {
            const response = await axios.post(`${VITE_API_BASE_URL}/scans/${id}/report`, {}, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth')}`
                }
            })

            const reportId = response.data.report_id
            if (reportId) {
                navigate(`/report/${reportId}`)
            } else {
                setScan((prev: any) => ({ ...prev, report_id: reportId }))
            }
        } catch (err: any) {
            setError(errorHandler(err));
        } finally {
            setIsAnalyzing(false)
        }
    }

    if (loading) {
        return (
            <div className="page-loading">
                <div className="loading-spinner-wrap">
                    <svg className="loading-spinner" viewBox="0 0 24 24">
                        <circle className="spinner-circle"></circle>
                        <path className="spinner-path"></path>
                    </svg>
                    <p className="loading-text">Loading scan results...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="alert alert-error">
                <div className="alert-content">
                    <strong className="alert-title">Error: </strong>
                    <span className="alert-message">{error}</span>
                </div>
                <button
                    onClick={() => navigate(-1)}
                    className="btn btn-sm btn-outline"
                >
                    Back to Dashboard
                </button>
            </div>
        )
    }

    if (!scan || !logs) return null

    const getStatusBadgeClass = (status: string) => {
        switch (status) {
            case 'success': return 'badge-success'
            case 'failure': return 'badge-danger'
            case 'vulnerability_detected': return 'badge-danger'
            default: return 'badge-neutral'
        }
    }

    return (
        <div className="scan-results-page">
            <div className="scan-results-container">
                <div className="scan-results-content">
                    <div className="page-header-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <button
                                onClick={() => navigate(-1)}
                                className="btn-icon"
                                aria-label="Back"
                            >
                                <svg className="icon-back" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <h1 className="page-title">Scan Results</h1>
                        </div>
                    </div>

                    <div className="card scan-card">
                        <div className="card-header scan-header">
                            <div className="scan-header-inner">
                                <div>
                                    <h2 className="scan-lab-title">{scan.lab?.name || `Lab #${scan.lab_id}`}</h2>
                                    <p className="scan-attack-type">{scan.attack_type}</p>
                                </div>
                                <span className={`badge badge-lg ${
                                    scan.status === 'completed' ? 'badge-success' :
                                    scan.status === 'running' ? 'badge-info' :
                                    'badge-neutral'}`}
                                >
                                    {scan.status.charAt(0).toUpperCase() + scan.status.slice(1)}
                                </span>
                            </div>
                        </div>

                        <div className="card-body scan-body">
                            {scan.status === 'completed' && (
                                <div className="ai-analysis-box">
                                    <h3 className="section-heading">AI Analysis Status</h3>
                                    <div>
                                        {scan.report || scan.report_id ? (
                                            <div className="ai-pending-row">
                                                <span className="badge badge-success badge-lg">
                                                    Analysis Complete
                                                </span>
                                                <button
                                                    onClick={() => navigate(`/report/${scan.report_id || scan.report?.id}`)}
                                                    className="btn btn-primary btn-sm"
                                                >
                                                    Check Report
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="ai-pending-row">
                                                <span className="status-note">
                                                    Waiting for AI Analysis
                                                </span>
                                                <button
                                                    onClick={analyzeScan}
                                                    disabled={isAnalyzing}
                                                    className="btn btn-primary btn-sm"
                                                >
                                                    {isAnalyzing ? (
                                                        <span className="btn-loading">
                                                            <svg className="loading-spinner-sm" viewBox="0 0 24 24">
                                                                <circle className="spinner-circle"></circle>
                                                                <path className="spinner-path"></path>
                                                            </svg>
                                                            Analyzing...
                                                        </span>
                                                    ) : (
                                                        'Analyze with AI'
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="activity-table-section">
                                <h3 className="section-heading">Recent Activity</h3>

                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th>Timestamp</th>
                                                <th>Payload</th>
                                                <th>Response</th>
                                                <th>Result</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {logs.length > 0 ? (
                                                logs.slice(0, 10).map((log: any) => (
                                                    <tr key={log.id}>
                                                        <td>
                                                            {new Date(log.timestamp).toLocaleString()}
                                                        </td>
                                                        <td>
                                                            <div className="code-cell font-mono">
                                                                {(log.payload || '').length > 50 ? `${(log.payload || '').substring(0, 50)}...` : (log.payload || '—')}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <div className="code-cell font-mono">
                                                                {(log.response || '').length > 30 ? `${(log.response || '').substring(0, 30)}...` : (log.response || '—')}
                                                            </div>
                                                        </td>
                                                        <td>
                                                            <span className={`badge ${getStatusBadgeClass(log.result)}`}>
                                                                {(log.result || '').includes('detection') ? 'Vulnerability Found' : (log.result || 'unknown')}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="table-empty">
                                                        No logs yet
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {logs.length > 10 && (
                                    <div className="table-more-logs">
                                        <a href="#" className="link-more">
                                            View {logs.length - 10} more logs
                                        </a>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ScanResults
