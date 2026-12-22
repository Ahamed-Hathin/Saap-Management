import React, { useState, useEffect, useRef, useCallback } from 'react';
import Layout from '../components/Layout';
import { Card, Table, Button, Modal, Form, Alert } from 'react-bootstrap';
import { Plus, Trash2, Download, Printer, Eye, Edit, Search, ReceiptIndianRupee } from 'lucide-react';
import Swal from 'sweetalert2';
import html2canvas from 'html2canvas';
import api from '../services/api';
import sappLogo from '../assets/Sapp Logo.jpg.jpeg';
import signatureImg from '../assets/Sign.png';

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: num % 1 !== 0 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const createEmptyItem = () => ({
  item: '',
  description: '',
  hsnCode: '4901',
  rate: '',
  quantity: '',
});

const calculateBillTotals = (items, discountInput, gstInput) => {
  const total = round2(
    items.reduce((sum, it) => {
      const rate = Math.max(0, Number(it.rate) || 0);
      const qty = Math.max(0, Number(it.quantity) || 0);
      return sum + rate * qty;
    }, 0)
  );
  const discount = round2(Math.max(0, Number(discountInput) || 0));
  const taxableAmount = round2(Math.max(0, total - discount));
  const gstPercentage =
    gstInput === '' || gstInput === null || gstInput === undefined
      ? 18
      : Math.max(0, Number(gstInput) || 0);
  const gstAmount = round2((taxableAmount * gstPercentage) / 100);
  const grandTotal = round2(taxableAmount + gstAmount);

  return { total, discount, taxableAmount, gstPercentage, gstAmount, grandTotal };
};

// Reusable SAPP Creation GST Invoice Markup
const GstInvoiceSheet = React.forwardRef(({ bill }, ref) => {
  if (!bill) return null;

  const items = bill.items || [];
  const totals = {
    total: bill.total ?? 0,
    discount: bill.discount ?? 0,
    taxableAmount: bill.taxableAmount ?? Math.max(0, (bill.total ?? 0) - (bill.discount ?? 0)),
    gstPercentage: bill.gstPercentage ?? 18,
    gstAmount: bill.gstAmount ?? 0,
    grandTotal: bill.grandTotal ?? 0,
  };

  return (
    <div
      ref={ref}
      style={{
        width: '794px',
        minHeight: '1123px',
        backgroundColor: '#ffffff',
        padding: '36px 44px',
        fontFamily: '"Times New Roman", Times, serif',
        color: '#000',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            color: '#151965',
            fontStyle: 'italic',
            fontWeight: 'bold',
            fontFamily: '"Brush Script MT", cursive',
            fontSize: '16px',
            paddingTop: '10px',
          }}
        >
          Prop. Praveen kumar
        </div>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <img
            src={sappLogo}
            alt="SAPP Creation Logo"
            style={{ maxWidth: '340px', maxHeight: '115px', objectFit: 'contain' }}
          />
          <div
            style={{
              fontSize: '13px',
              color: '#151965',
              marginTop: '4px',
              maxWidth: '460px',
              lineHeight: '1.3',
              fontWeight: '500',
            }}
          >
            Wedding Invitation, Multicolor Designing, Visiting Card, Id Cards, Non Woven Bags &amp; Offset Printing,
            Notice, Bookwork, Flex, &amp; Calendar.
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            right: 0,
            color: '#151965',
            fontSize: '13px',
            fontWeight: 'bold',
            textAlign: 'right',
            fontFamily: 'Arial, sans-serif',
            paddingTop: '10px',
          }}
        >
          <div>Ph : 0431-4010547</div>
          <div>Cell : 88833 72047</div>
          <div style={{ fontWeight: 'bold', fontSize: '11px' }}>sappcreation.tpj@gmail.com</div>
        </div>
      </div>

      {/* Address bar */}
      <div style={{ marginTop: '10px' }}>
        <div
          style={{
            borderTop: '1px solid #c93329',
            borderBottom: '3px solid #c93329',
            padding: '5px 0',
            textAlign: 'center',
          }}
        >
          <span style={{ color: '#151965', fontWeight: 'bold', fontSize: '14px', fontStyle: 'italic' }}>
            No.3/4, Shop No.03, 1st Floor, Alam Tower, Allimal St, Trichy - 8.
          </span>
        </div>
        <div style={{ height: '5px', backgroundColor: '#c93329', marginTop: '2px' }} />
      </div>

      {/* Title */}
      <div
        style={{
          textAlign: 'center',
          marginTop: '14px',
          fontSize: '18px',
          fontWeight: 'bold',
          color: '#151965',
          letterSpacing: '1.5px',
          fontFamily: 'Arial, sans-serif',
        }}
      >
        TAX INVOICE
      </div>

      {/* GST / Invoice Meta */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginTop: '12px',
          padding: '12px 14px',
          border: '1px solid #151965',
          borderRadius: '4px',
          fontFamily: 'Arial, sans-serif',
          fontSize: '13px',
        }}
      >
        <div>
          <div style={{ color: '#c93329', fontWeight: 'bold', fontSize: '14px', marginBottom: '6px' }}>
            GST No: 33CAPPP6674J1ZZ
          </div>
          <div style={{ color: '#151965', fontWeight: 'bold', marginBottom: '2px' }}>Bill To:</div>
          <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#111' }}>{bill.companyName}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#151965', fontWeight: 'bold', fontSize: '14px', marginBottom: '4px' }}>
            Invoice No: <span style={{ color: '#111' }}>{bill.billNumber}</span>
          </div>
          <div style={{ color: '#151965', fontWeight: 'bold', fontSize: '13px' }}>
            Date:{' '}
            <span style={{ color: '#111' }}>
              {new Date(bill.billDate || bill.createdAt).toLocaleDateString('en-GB', {
                timeZone: 'Asia/Kolkata',
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div style={{ marginTop: '20px', flexGrow: 1, fontFamily: 'Arial, sans-serif' }}>
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '13px',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: '#151965', color: '#ffffff' }}>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'center', width: '7%' }}>
                S.No
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'left', width: '20%' }}>
                Item
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'left', width: '26%' }}>
                Description
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'center', width: '12%' }}>
                HSN Code
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'right', width: '12%' }}>
                Rate
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'center', width: '9%' }}>
                Qty
              </th>
              <th style={{ padding: '10px 8px', border: '1px solid #151965', textAlign: 'right', width: '14%' }}>
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={it._id || idx} style={{ backgroundColor: idx % 2 === 1 ? '#f8f9fc' : '#ffffff' }}>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                  {it.serialNumber || idx + 1}
                </td>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', fontWeight: '600' }}>{it.item}</td>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', whiteSpace: 'pre-wrap' }}>
                  {it.description || '-'}
                </td>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                  {it.hsnCode || '-'}
                </td>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'right' }}>
                  {formatCurrency(it.rate)}
                </td>
                <td style={{ padding: '9px 8px', border: '1px solid #cbd5e1', textAlign: 'center' }}>
                  {it.quantity}
                </td>
                <td
                  style={{
                    padding: '9px 8px',
                    border: '1px solid #cbd5e1',
                    textAlign: 'right',
                    fontWeight: '600',
                  }}
                >
                  {formatCurrency(it.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Summary Box */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
          <table style={{ width: '320px', borderCollapse: 'collapse', fontSize: '14px' }}>
            <tbody>
              <tr>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', color: '#334155', fontWeight: '600' }}>
                  Total
                </td>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: '600' }}>
                  {formatCurrency(totals.total)}
                </td>
              </tr>
              <tr>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', color: '#334155', fontWeight: '600' }}>
                  Discount
                </td>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: '600' }}>
                  - {formatCurrency(totals.discount)}
                </td>
              </tr>
              {totals.discount > 0 && (
                <tr>
                  <td
                    style={{
                      padding: '8px 12px',
                      border: '1px solid #cbd5e1',
                      color: '#334155',
                      fontWeight: '600',
                      backgroundColor: '#f8f9fc',
                    }}
                  >
                    Taxable Amount
                  </td>
                  <td
                    style={{
                      padding: '8px 12px',
                      border: '1px solid #cbd5e1',
                      textAlign: 'right',
                      fontWeight: '600',
                      backgroundColor: '#f8f9fc',
                    }}
                  >
                    {formatCurrency(totals.taxableAmount)}
                  </td>
                </tr>
              )}
              <tr>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', color: '#334155', fontWeight: '600' }}>
                  GST ({totals.gstPercentage}%)
                </td>
                <td style={{ padding: '8px 12px', border: '1px solid #cbd5e1', textAlign: 'right', fontWeight: '600' }}>
                  {formatCurrency(totals.gstAmount)}
                </td>
              </tr>
              <tr style={{ backgroundColor: '#151965', color: '#ffffff' }}>
                <td style={{ padding: '10px 12px', border: '1px solid #151965', fontWeight: 'bold', fontSize: '16px' }}>
                  Grand Total
                </td>
                <td
                  style={{
                    padding: '10px 12px',
                    border: '1px solid #151965',
                    textAlign: 'right',
                    fontWeight: 'bold',
                    fontSize: '16px',
                  }}
                >
                  {formatCurrency(totals.grandTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ fontSize: '12px', color: '#151965', alignSelf: 'flex-end' }}>
          <div style={{ fontWeight: 'bold' }}>Terms &amp; Conditions:</div>
          <div>Thank you for your business!</div>
        </div>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ color: '#151965', fontSize: '13px', marginBottom: '2px' }}>For Sapp Creation</div>
          <img src={signatureImg} alt="Signature" style={{ maxHeight: '58px', objectFit: 'contain', margin: '2px 0' }} />
          <div style={{ color: '#151965', fontWeight: 'bold', fontSize: '14px' }}>Authorised Signatory</div>
        </div>
      </div>
    </div>
  );
});

// Isolated Modal Form so typing stays fast and responsive
const GstBillModal = React.memo(({ show, onHide, editingBill, nextBillNumber, jobTypes, onSaved }) => {
  const [companyName, setCompanyName] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);
  const [discount, setDiscount] = useState('0');
  const [gstPercentage, setGstPercentage] = useState('18');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (show) {
      if (editingBill) {
        setCompanyName(editingBill.companyName || '');
        setItems(
          editingBill.items && editingBill.items.length > 0
            ? editingBill.items.map((it) => ({
                item: it.item || '',
                description: it.description || '',
                hsnCode: it.hsnCode !== undefined && it.hsnCode !== null ? String(it.hsnCode) : '4901',
                rate: it.rate !== undefined && it.rate !== null ? String(it.rate) : '',
                quantity: it.quantity !== undefined && it.quantity !== null ? String(it.quantity) : '',
              }))
            : [createEmptyItem()]
        );
        setDiscount(editingBill.discount !== undefined ? String(editingBill.discount) : '0');
        setGstPercentage(editingBill.gstPercentage !== undefined ? String(editingBill.gstPercentage) : '18');
      } else {
        setCompanyName('');
        setItems([createEmptyItem()]);
        setDiscount('0');
        setGstPercentage('18');
      }
      setError('');
      setIsSaving(false);
    }
  }, [show, editingBill]);

  const totals = calculateBillTotals(items, discount, gstPercentage);

  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!companyName.trim()) {
      setError('Company Name is required.');
      return;
    }
    if (items.length === 0) {
      setError('At least one item is required.');
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (!items[i].item.trim()) {
        setError(`Please select an Item for row ${i + 1}.`);
        return;
      }
      if (items[i].rate === '' || Number(items[i].rate) < 0) {
        setError(`Please enter a valid Rate for row ${i + 1}.`);
        return;
      }
      if (items[i].quantity === '' || Number(items[i].quantity) <= 0) {
        setError(`Please enter a valid Quantity for row ${i + 1}.`);
        return;
      }
    }

    const payload = {
      companyName: companyName.trim(),
      items: items.map((it, idx) => ({
        serialNumber: idx + 1,
        item: it.item.trim(),
        description: (it.description || '').trim(),
        hsnCode: it.hsnCode !== undefined && it.hsnCode !== null ? String(it.hsnCode).trim() : '4901',
        rate: Number(it.rate) || 0,
        quantity: Number(it.quantity) || 0,
      })),
      discount: Number(discount) || 0,
      gstPercentage: gstPercentage === '' ? 18 : Number(gstPercentage) || 0,
    };

    setIsSaving(true);
    try {
      if (editingBill) {
        await api.put(`/gst-bills/${editingBill._id}`, payload);
      } else {
        await api.post('/gst-bills', payload);
      }
      onSaved(Boolean(editingBill));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save GST bill');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      backdrop="static"
      show={show}
      onHide={onHide}
      centered
      size="lg"
      contentClassName="border-0 rounded-4 shadow-lg"
    >
      <Modal.Header closeButton className="border-0 pb-0 mt-3 mx-2">
        <Modal.Title className="fw-bold">
          {editingBill ? `Edit GST Bill #${editingBill.billNumber}` : 'Create New GST Bill'}
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="px-4 pt-3 pb-2" style={{ maxHeight: 'calc(100vh - 210px)', overflowY: 'auto' }}>
          {error && (
            <Alert variant="danger" className="border-0 bg-danger bg-opacity-10 text-danger py-2">
              {error}
            </Alert>
          )}

          {/* Company & Bill Number */}
          <div className="row g-3 mb-4">
            <div className="col-md-8">
              <Form.Label className="fw-semibold">
                Company Name <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                required
                placeholder="e.g. ABC Enterprises"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="bg-light"
              />
            </div>
            <div className="col-md-4">
              <Form.Label className="fw-semibold">Invoice / Bill No</Form.Label>
              <Form.Control
                type="text"
                readOnly
                value={editingBill ? editingBill.billNumber : nextBillNumber ?? '...'}
                className="bg-light fw-bold text-primary"
              />
            </div>
          </div>

          {/* Line Items Cards (matching Create Order modal style) */}
          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="fw-bold mb-0">
                Bill Items (Line Items) <span className="text-danger">*</span>
              </h6>
              <span className="badge bg-primary bg-opacity-10 text-primary fw-semibold">
                {items.length} {items.length === 1 ? 'Item' : 'Items'}
              </span>
            </div>

            {items.map((row, index) => {
              const rowAmount = round2((Number(row.rate) || 0) * (Number(row.quantity) || 0));
              const hasLegacyItem = row.item && !jobTypes.includes(row.item);

              return (
                <div key={index} className="border rounded-3 p-3 mb-3 bg-white position-relative shadow-sm">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-light text-secondary border fw-semibold">
                      S.No #{index + 1}
                    </span>
                    {items.length > 1 && (
                      <Button
                        variant="link"
                        type="button"
                        className="text-danger p-0"
                        onClick={() => handleRemoveItem(index)}
                        title="Remove item"
                      >
                        <Trash2 size={18} />
                      </Button>
                    )}
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <Form.Label className="small fw-semibold mb-1">
                        Item (Job Type) <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        required
                        value={row.item}
                        onChange={(e) => handleItemChange(index, 'item', e.target.value)}
                        className="bg-light"
                      >
                        <option value="">Select Job Type</option>
                        {hasLegacyItem && <option value={row.item}>{row.item}</option>}
                        {jobTypes.map((jt) => (
                          <option key={jt} value={jt}>
                            {jt}
                          </option>
                        ))}
                      </Form.Select>
                    </div>

                    <div className="col-md-6">
                      <Form.Label className="small fw-semibold mb-1">HSN Code</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="4901"
                        value={row.hsnCode}
                        onChange={(e) => handleItemChange(index, 'hsnCode', e.target.value)}
                        className="bg-light"
                      />
                    </div>

                    <div className="col-12">
                      <Form.Label className="small fw-semibold mb-1">Description</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="Enter item details / description"
                        value={row.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                        className="bg-light"
                      />
                    </div>

                    <div className="col-md-4">
                      <Form.Label className="small fw-semibold mb-1">
                        Rate (₹) <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="any"
                        required
                        placeholder="0"
                        value={row.rate}
                        onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                        className="bg-light"
                      />
                    </div>

                    <div className="col-md-4">
                      <Form.Label className="small fw-semibold mb-1">
                        Quantity <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        min="0"
                        step="any"
                        required
                        placeholder="1"
                        value={row.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        className="bg-light"
                      />
                    </div>

                    <div className="col-md-4">
                      <Form.Label className="small fw-semibold mb-1">Amount (₹)</Form.Label>
                      <Form.Control
                        type="text"
                        readOnly
                        value={formatCurrency(rowAmount)}
                        className="bg-light fw-bold text-dark"
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="d-flex justify-content-end mb-2">
              <Button variant="outline-primary" size="sm" type="button" onClick={handleAddItem}>
                <Plus size={16} className="me-1" /> Add Item
              </Button>
            </div>
          </div>

          {/* Payment & Tax Summary */}
          <div className="border rounded-3 p-3 bg-light">
            <h6 className="fw-bold mb-3">Tax &amp; Total Summary</h6>

            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <Form.Label className="small fw-semibold mb-1">Total (₹)</Form.Label>
                <Form.Control
                  type="text"
                  readOnly
                  value={formatCurrency(totals.total)}
                  className="bg-white fw-bold text-dark"
                />
              </div>
              <div className="col-md-4">
                <Form.Label className="small fw-semibold mb-1">Discount (₹)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="bg-white"
                />
              </div>
              <div className="col-md-4">
                <Form.Label className="small fw-semibold mb-1">GST (%)</Form.Label>
                <Form.Control
                  type="number"
                  min="0"
                  step="any"
                  placeholder="18"
                  value={gstPercentage}
                  onChange={(e) => setGstPercentage(e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="bg-white rounded-3 border p-3">
              <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                <span>Total</span>
                <span className="fw-semibold text-dark">{formatCurrency(totals.total)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                <span>Discount</span>
                <span className="fw-semibold text-danger">- {formatCurrency(totals.discount)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                <span>After Discount (Taxable)</span>
                <span className="fw-semibold text-dark">{formatCurrency(totals.taxableAmount)}</span>
              </div>
              <div className="d-flex justify-content-between align-items-center small text-muted mb-2">
                <span>GST ({totals.gstPercentage}%)</span>
                <span className="fw-semibold text-dark">{formatCurrency(totals.gstAmount)}</span>
              </div>
              <hr className="my-2" />
              <div className="d-flex justify-content-between align-items-center">
                <span className="fw-bold fs-5 text-primary">Grand Total</span>
                <span className="fw-bold fs-5 text-success">{formatCurrency(totals.grandTotal)}</span>
              </div>
            </div>
          </div>
        </Modal.Body>

        <Modal.Footer className="border-0 px-4 pb-4 pt-3 d-flex justify-content-end gap-2">
          <Button variant="light" type="button" onClick={onHide} className="fw-medium text-secondary px-4" disabled={isSaving}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={isSaving} className="fw-semibold px-4 shadow-sm">
            {isSaving ? 'Saving...' : editingBill ? 'Update Bill' : 'Create Bill'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
});

const GstBilling = () => {
  const [bills, setBills] = useState([]);
  const [jobTypes, setJobTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [nextBillNumber, setNextBillNumber] = useState(1);

  const [viewBill, setViewBill] = useState(null);
  const [downloadBill, setDownloadBill] = useState(null);
  const downloadRef = useRef(null);

  const fetchBills = useCallback(async () => {
    try {
      const res = await api.get('/gst-bills');
      setBills(res.data || []);
    } catch (err) {
      console.error('Error fetching GST bills:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings');
      if (res.data && Array.isArray(res.data.jobTypes)) {
        setJobTypes(res.data.jobTypes);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  }, []);

  const fetchNextBillNumber = useCallback(async () => {
    try {
      const res = await api.get('/gst-bills/next-number');
      if (res.data && res.data.nextBillNumber) {
        setNextBillNumber(res.data.nextBillNumber);
      }
    } catch (err) {
      console.error('Error fetching next bill number:', err);
    }
  }, []);

  useEffect(() => {
    fetchBills();
    fetchSettings();
  }, [fetchBills, fetchSettings]);

  const handleOpenCreate = async () => {
    setEditingBill(null);
    // Always fetch latest Settings job types & next sequential bill number
    await Promise.all([fetchSettings(), fetchNextBillNumber()]);
    setShowFormModal(true);
  };

  const handleOpenEdit = async (bill) => {
    setEditingBill(bill);
    await fetchSettings();
    setShowFormModal(true);
  };

  const handleSaved = (wasEdit) => {
    setShowFormModal(false);
    setEditingBill(null);
    fetchBills();
    Swal.fire({
      title: wasEdit ? 'Bill Updated' : 'Bill Created',
      icon: 'success',
      timer: 1500,
      showConfirmButton: false,
    });
  };

  const handleDelete = async (bill) => {
    const result = await Swal.fire({
      title: `Delete Bill #${bill.billNumber}?`,
      text: `This will permanently delete the GST bill for ${bill.companyName}.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Yes, delete it',
    });
    if (result.isConfirmed) {
      try {
        await api.delete(`/gst-bills/${bill._id}`);
        fetchBills();
        Swal.fire({
          title: 'Deleted',
          icon: 'success',
          timer: 1400,
          showConfirmButton: false,
        });
      } catch (err) {
        Swal.fire('Error', err.response?.data?.message || 'Failed to delete bill', 'error');
      }
    }
  };

  const handleDownload = (bill) => {
    setDownloadBill(bill);
    setTimeout(async () => {
      if (downloadRef.current) {
        try {
          const canvas = await html2canvas(downloadRef.current, {
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            backgroundColor: '#ffffff',
          });
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              const safeName = (bill.companyName || 'Bill').replace(/[^a-z0-9]/gi, '_');
              link.download = `GST_Bill_${bill.billNumber}_${safeName}.png`;
              link.href = url;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
            setDownloadBill(null);
          }, 'image/png');
        } catch (err) {
          console.error('Error generating invoice image:', err);
          Swal.fire('Error', 'Failed to generate invoice image.', 'error');
          setDownloadBill(null);
        }
      } else {
        setDownloadBill(null);
      }
    }, 80);
  };

  const handlePrint = (bill) => {
    setDownloadBill(bill);
    setTimeout(async () => {
      if (!downloadRef.current) {
        setDownloadBill(null);
        return;
      }
      try {
        const canvas = await html2canvas(downloadRef.current, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff',
        });
        const imgData = canvas.toDataURL('image/png');
        const printWindow = window.open('', '_blank', 'width=900,height=700');
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>GST Bill #${bill.billNumber} - ${bill.companyName}</title>
                <style>
                  body { margin: 0; display: flex; justify-content: center; background: #fff; }
                  img { width: 100%; max-width: 210mm; height: auto; }
                  @media print {
                    @page { size: A4; margin: 0; }
                    body { margin: 0; }
                    img { width: 100%; height: auto; }
                  }
                </style>
              </head>
              <body>
                <img src="${imgData}" onload="window.print();" />
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      } catch (err) {
        console.error('Error printing invoice:', err);
        Swal.fire('Error', 'Failed to open print preview.', 'error');
      } finally {
        setDownloadBill(null);
      }
    }, 80);
  };

  const filteredBills = bills.filter((bill) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    const matchesCompany = (bill.companyName || '').toLowerCase().includes(q);
    const matchesNumber = String(bill.billNumber || '').includes(q);
    const matchesItem = (bill.items || []).some(
      (it) =>
        (it.item || '').toLowerCase().includes(q) ||
        (it.description || '').toLowerCase().includes(q) ||
        (it.hsnCode || '').toLowerCase().includes(q)
    );
    return matchesCompany || matchesNumber || matchesItem;
  });

  return (
    <Layout>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h3 className="fw-bold mb-1 d-flex align-items-center gap-2">
            <ReceiptIndianRupee size={26} className="text-primary" /> GST Billing
          </h3>
          <p className="text-muted small mb-0">Create, manage, print, and download GST bills</p>
        </div>
        <Button
          variant="primary"
          onClick={handleOpenCreate}
          className="d-flex align-items-center gap-2 shadow-sm fw-medium px-3"
        >
          <Plus size={18} /> Create Bill
        </Button>
      </div>

      {/* Search */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3">
          <div className="position-relative" style={{ maxWidth: '380px' }}>
            <Search
              size={18}
              className="text-muted position-absolute top-50 translate-middle-y"
              style={{ left: '12px' }}
            />
            <Form.Control
              type="text"
              placeholder="Search by company, bill no, item, HSN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ paddingLeft: '38px' }}
              className="bg-light border-0"
            />
          </div>
        </Card.Body>
      </Card>

      {/* Bills List */}
      <Card className="border-0 shadow-sm rounded-4">
        <Card.Body className="p-0 p-md-3">
          {isLoading ? (
            <div className="text-center py-5 text-muted">Loading GST bills...</div>
          ) : filteredBills.length === 0 ? (
            <div className="text-center py-5">
              <p className="text-muted mb-3">
                {searchTerm ? 'No GST bills match your search.' : 'No GST bills created yet.'}
              </p>
              {!searchTerm && (
                <Button variant="outline-primary" onClick={handleOpenCreate}>
                  <Plus size={16} className="me-1" /> Create Bill
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="table-responsive d-none d-md-block">
                <Table hover className="align-middle mb-0">
                  <thead className="bg-light">
                    <tr className="small text-muted text-uppercase">
                      <th>Invoice No</th>
                      <th>Company Name</th>
                      <th>Date</th>
                      <th className="text-center">Items</th>
                      <th className="text-end">Total</th>
                      <th className="text-end">Discount</th>
                      <th className="text-end">GST</th>
                      <th className="text-end">Grand Total</th>
                      <th className="text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBills.map((bill) => (
                      <tr key={bill._id}>
                        <td>
                          <span className="badge bg-primary bg-opacity-10 text-primary fw-bold px-2 py-1">
                            #{bill.billNumber}
                          </span>
                        </td>
                        <td className="fw-semibold">{bill.companyName}</td>
                        <td className="text-muted small">{formatDateDisplay(bill.billDate || bill.createdAt)}</td>
                        <td className="text-center">{bill.items?.length || 0}</td>
                        <td className="text-end">{formatCurrency(bill.total)}</td>
                        <td className="text-end text-danger">
                          {bill.discount > 0 ? `- ${formatCurrency(bill.discount)}` : '₹0'}
                        </td>
                        <td className="text-end small">
                          {formatCurrency(bill.gstAmount)}{' '}
                          <span className="text-muted">({bill.gstPercentage}%)</span>
                        </td>
                        <td className="text-end fw-bold text-success">{formatCurrency(bill.grandTotal)}</td>
                        <td>
                          <div className="d-flex justify-content-center gap-1">
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={() => setViewBill(bill)}
                              title="View Invoice"
                            >
                              <Eye size={15} />
                            </Button>
                            <Button
                              variant="outline-info"
                              size="sm"
                              onClick={() => handleDownload(bill)}
                              title="Download PNG"
                            >
                              <Download size={15} />
                            </Button>
                            <Button
                              variant="outline-dark"
                              size="sm"
                              onClick={() => handlePrint(bill)}
                              title="Print Invoice"
                            >
                              <Printer size={15} />
                            </Button>
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => handleOpenEdit(bill)}
                              title="Edit Bill"
                            >
                              <Edit size={15} />
                            </Button>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleDelete(bill)}
                              title="Delete Bill"
                            >
                              <Trash2 size={15} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Mobile Cards */}
              <div className="d-md-none p-3 d-flex flex-column gap-3">
                {filteredBills.map((bill) => (
                  <div key={bill._id} className="border rounded-3 p-3 bg-white shadow-sm">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <span className="badge bg-primary bg-opacity-10 text-primary fw-bold me-2">
                          #{bill.billNumber}
                        </span>
                        <span className="fw-bold">{bill.companyName}</span>
                      </div>
                      <span className="text-muted small">{formatDateDisplay(bill.billDate || bill.createdAt)}</span>
                    </div>
                    <div className="small text-muted mb-2">
                      <div>Items: {bill.items?.length || 0}</div>
                      <div>Total: {formatCurrency(bill.total)}</div>
                      <div>Discount: {formatCurrency(bill.discount)}</div>
                      <div>
                        GST ({bill.gstPercentage}%): {formatCurrency(bill.gstAmount)}
                      </div>
                      <div className="fw-bold text-success fs-6 mt-1">
                        Grand Total: {formatCurrency(bill.grandTotal)}
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                      <Button variant="outline-secondary" size="sm" onClick={() => setViewBill(bill)}>
                        <Eye size={14} className="me-1" /> View
                      </Button>
                      <Button variant="outline-info" size="sm" onClick={() => handleDownload(bill)}>
                        <Download size={14} />
                      </Button>
                      <Button variant="outline-dark" size="sm" onClick={() => handlePrint(bill)}>
                        <Printer size={14} />
                      </Button>
                      <Button variant="outline-primary" size="sm" onClick={() => handleOpenEdit(bill)}>
                        <Edit size={14} />
                      </Button>
                      <Button variant="outline-danger" size="sm" onClick={() => handleDelete(bill)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Create / Edit Modal */}
      <GstBillModal
        show={showFormModal}
        onHide={() => {
          setShowFormModal(false);
          setEditingBill(null);
        }}
        editingBill={editingBill}
        nextBillNumber={nextBillNumber}
        jobTypes={jobTypes}
        onSaved={handleSaved}
      />

      {/* View Invoice Modal */}
      <Modal
        show={Boolean(viewBill)}
        onHide={() => setViewBill(null)}
        centered
        size="lg"
        contentClassName="border-0 rounded-4 shadow-lg"
      >
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">
            GST Invoice #{viewBill?.billNumber}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="overflow-auto d-flex justify-content-center bg-light p-3">
          <div style={{ transformOrigin: 'top center', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
            <GstInvoiceSheet bill={viewBill} />
          </div>
        </Modal.Body>
        <Modal.Footer className="border-0">
          <Button variant="light" onClick={() => setViewBill(null)}>
            Close
          </Button>
          {viewBill && (
            <>
              <Button variant="outline-dark" onClick={() => handlePrint(viewBill)}>
                <Printer size={16} className="me-1" /> Print
              </Button>
              <Button variant="primary" onClick={() => handleDownload(viewBill)}>
                <Download size={16} className="me-1" /> Download PNG
              </Button>
            </>
          )}
        </Modal.Footer>
      </Modal>

      {/* Hidden Offscreen Render for PNG Download / Print */}
      {downloadBill && (
        <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
          <GstInvoiceSheet ref={downloadRef} bill={downloadBill} />
        </div>
      )}
    </Layout>
  );
};

export default GstBilling;
