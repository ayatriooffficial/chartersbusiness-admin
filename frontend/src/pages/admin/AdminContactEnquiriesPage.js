import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import PageLayout from '../../components/Layout/PageLayout';
import Card from '../../components/Common/Card';
import { contactEnquiryService } from '../../services/api';

const statuses = { new: 'New', 'in-progress': 'In progress', resolved: 'Resolved' };
const statusOptions = Object.entries(statuses).map(([value, label]) => (
  <option key={value} value={value}>{label}</option>
));
const columns = ['Date', 'Name', 'Email', 'Enquiry Type', 'Course/Company', 'Status', 'Actions'];
const controlStyle = {
  padding: '8px 10px',
  border: '1px solid var(--border)',
  borderRadius: 8,
  background: 'var(--bg-card)',
  color: 'var(--text-primary)'
};
const cellStyle = {
  padding: '12px 10px',
  textAlign: 'left',
  overflowWrap: 'anywhere',
  borderBottom: '1px solid var(--border)'
};
const flexStyle = { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' };

function EnquiryDetails({ id }) {
  const [enquiry, setEnquiry] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    contactEnquiryService.getById(id)
      .then((data) => { if (active) setEnquiry(data); })
      .catch((err) => { if (active) setError(err.message || 'Failed to load enquiry'); });
    return () => { active = false; };
  }, [id]);

  if (error) return <p role="alert" style={{ color: 'var(--red)' }}>{error}</p>;
  if (!enquiry) return <div className="shimmer" role="status" aria-label="Loading enquiry" style={{ height: 160 }} />;

  const fields = [
    ['Full name', enquiry.fullName],
    ['Email', enquiry.email],
    ['Phone', enquiry.phone],
    ['Enquiry type', enquiry.enquiryType],
    enquiry.course && ['Course', enquiry.course],
    enquiry.companyName && ['Company name', enquiry.companyName],
    ['Message', enquiry.message],
    ['Status', statuses[enquiry.status]],
    ['Submitted', new Date(enquiry.createdAt).toLocaleString()]
  ].filter(Boolean);

  return (
    <dl style={{ display: 'grid', gap: 12, margin: '16px 0 0' }}>
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt style={{ fontWeight: 600 }}>{label}</dt>
          <dd style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: 'var(--text-secondary)' }}>
            {value || '—'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function AdminContactEnquiriesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState(null);
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const timer = setTimeout(async () => {
      try {
        const data = await contactEnquiryService.getAll({
          status: statusFilter || undefined, search: search.trim() || undefined, page
        });
        if (!active) return;
        if (page > Math.max(data.totalPages, 1)) {
          setPage(Math.max(data.totalPages, 1));
          return;
        }
        setResult(data);
        setLoading(false);
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to fetch contact enquiries');
          setLoading(false);
        }
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [statusFilter, search, page, revision]);

  const handleStatusChange = async (id, status) => {
    try {
      setPendingId(id);
      const updated = await contactEnquiryService.updateStatus(id, status);
      setResult((current) => ({
        ...current,
        enquiries: current.enquiries.map((item) => item._id === id ? updated : item)
      }));
      setRevision((current) => current + 1);
      toast.success('Enquiry status updated');
    } catch (err) {
      toast.error(err.message || 'Failed to update enquiry status');
    } finally {
      setPendingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this contact enquiry?')) return;
    try {
      setPendingId(id);
      await contactEnquiryService.delete(id);
      setRevision((current) => current + 1);
      toast.success('Enquiry deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete enquiry');
    } finally {
      setPendingId(null);
    }
  };

  return (
    <PageLayout title="Contact Enquiries">
      <Card hover={false} style={{ marginBottom: 14 }}>
        <div style={flexStyle}>
          <label htmlFor="contact-status-filter">Status</label>
          <select
            id="contact-status-filter"
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
            style={controlStyle}
          >
            <option value="">All</option>
            {statusOptions}
          </select>
          <label htmlFor="contact-search">Search</label>
          <input
            id="contact-search"
            type="search"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            placeholder="Name or email"
            style={{ ...controlStyle, maxWidth: '100%' }}
          />
        </div>
      </Card>

      {loading ? (
        <div className="shimmer" role="status" aria-label="Loading enquiries" style={{ height: 240, borderRadius: 14 }} />
      ) : error ? (
        <Card hover={false}><p role="alert" style={{ color: 'var(--red)' }}>{error}</p></Card>
      ) : result.enquiries.length === 0 ? (
        <Card hover={false}><p style={{ color: 'var(--text-secondary)' }}>No contact enquiries found.</p></Card>
      ) : (
        <Card hover={false}>
          <div role="region" aria-label="Contact enquiries table" tabIndex={0} style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse' }}>
              <thead>
                <tr>{columns.map((column) => <th key={column} scope="col" style={cellStyle}>{column}</th>)}</tr>
              </thead>
              <tbody>
                {result.enquiries.map((enquiry) => {
                  const name = enquiry.fullName;
                  return (
                    <tr key={enquiry._id}>
                      <td style={cellStyle}>{new Date(enquiry.createdAt).toLocaleDateString()}</td>
                      <th scope="row" style={cellStyle}>{name}</th>
                      <td style={cellStyle}>{enquiry.email}</td>
                      <td style={cellStyle}>{enquiry.enquiryType || '—'}</td>
                      <td style={cellStyle}>{enquiry.course || enquiry.companyName || '—'}</td>
                      <td style={cellStyle}>
                        <select
                          aria-label={`Status for ${name}`}
                          value={enquiry.status}
                          disabled={Boolean(pendingId)}
                          onChange={(event) => handleStatusChange(enquiry._id, event.target.value)}
                          style={controlStyle}
                        >
                          {statusOptions}
                        </select>
                      </td>
                      <td style={cellStyle}>
                        <div style={flexStyle}>
                          <button type="button" style={controlStyle} onClick={() => {
                            setSelectedId(enquiry._id);
                            dialog.current.showModal();
                          }}>View</button>
                          <button type="button" disabled={Boolean(pendingId)} style={{ ...controlStyle, color: 'var(--red)' }}
                            onClick={() => handleDelete(enquiry._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {result.totalPages > 1 && (
            <nav aria-label="Contact enquiries pages" style={{ ...flexStyle, justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="button" style={controlStyle} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {result.currentPage} of {result.totalPages}</span>
              <button type="button" style={controlStyle} disabled={page >= result.totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </nav>
          )}
        </Card>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="contact-detail-title"
        onClose={() => setSelectedId(null)}
        style={{
          width: 'min(560px, calc(100% - 32px))', maxHeight: 'calc(100% - 32px)',
          margin: 'auto', padding: 24, border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', background: 'var(--bg-card)',
          color: 'var(--text-primary)', overscrollBehavior: 'contain'
        }}
      >
        <div style={{ ...flexStyle, justifyContent: 'space-between' }}>
          <h2 id="contact-detail-title">Enquiry details</h2>
          <form method="dialog"><button style={controlStyle}>Close</button></form>
        </div>
        {selectedId && <EnquiryDetails key={selectedId} id={selectedId} />}
      </dialog>
    </PageLayout>
  );
}
