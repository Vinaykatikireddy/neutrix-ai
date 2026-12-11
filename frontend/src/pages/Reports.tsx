import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { errorHandler } from '../utils/errorHandler'

const VITE_API_BASE_URL = import.meta.env.VITE_API_BASE_URL

const Reports: React.FC = () => {
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await axios.get(`${VITE_API_BASE_URL}/reports`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth')}`,
          },
        })
        const sorted = [...(response.data || [])].sort(
          (a: any, b: any) =>
            new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime()
        )
        setReports(sorted)
      } catch (err: any) {
        setError(errorHandler(err))
      } finally {
        setLoading(false)
      }
    }

    fetchReports()
  }, [])

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner-wrap">
          <svg className="loading-spinner" viewBox="0 0 24 24">
            <circle className="spinner-circle"></circle>
            <path className="spinner-path"></path>
          </svg>
          <p className="loading-text">Loading reports...</p>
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
        <button onClick={() => navigate('/dashboard')} className="btn btn-sm btn-outline">
          Back to Dashboard
        </button>
      </div>
    )
  }

  return (
    <div className="scan-history-page">
      <div className="scan-history-container">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">AI Reports</h1>
            <p className="page-subtitle">
              Every AI-generated assessment report, newest first.
            </p>
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn btn-outline btn-sm"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="card table-card">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Scan</th>
                  <th>Format</th>
                  <th>Generated</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.length > 0 ? (
                  reports.map((report) => (
                    <tr key={report.id}>
                      <td className="font-mono">#{report.id}</td>
                      <td className="font-mono">#{report.scan_id}</td>
                      <td>{report.format}</td>
                      <td>
                        {report.generated_at
                          ? new Date(report.generated_at).toLocaleString()
                          : '—'}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            report.status === 'generated'
                              ? 'badge-success'
                              : report.status === 'pending'
                              ? 'badge-warning'
                              : 'badge-danger'
                          }`}
                        >
                          {report.status}
                        </span>
                      </td>
                      <td>
                        <button
                          onClick={() => navigate(`/report/${report.id}`)}
                          className="btn btn-sm btn-outline"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="table-empty">
                      No reports found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Reports
