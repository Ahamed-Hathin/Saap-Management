import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Layout from '../components/Layout';
import { Card, Table, Button, Modal, Form, Alert } from 'react-bootstrap';
import { Plus, Trash2, Download, Printer, Eye, Edit, Search, ReceiptIndianRupee } from 'lucide-react';
import Swal from 'sweetalert2';
import html2canvas from 'html2canvas';
import api from '../services/api';

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const normalizePhone = (val) => String(val || '').replace(/\D/g, '');

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: num % 1 !== 0 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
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

const formatAmount2 = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatBillDateDash = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr)
    .toLocaleDateString('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    .replace(/\//g, '-');
};

const numberToIndianWords = (amount) => {
  const ones = [
    '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE',
    'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN',
    'SEVENTEEN', 'EIGHTEEN', 'NINETEEN',
  ];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  const twoDigits = (n) => {
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o ? `${tens[t]}-${ones[o]}` : tens[t];
  };

  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const r = n % 100;
    if (!h) return twoDigits(r);
    return r ? `${ones[h]} HUNDRED ${twoDigits(r)}` : `${ones[h]} HUNDRED`;
  };

  const convertInt = (num) => {
    if (num === 0) return 'ZERO';
    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const rest = num % 1000;
    const parts = [];
    if (crore) parts.push(`${convertInt(crore)} CRORE`);
    if (lakh) parts.push(`${twoDigits(lakh)} LAKH`);
    if (thousand) parts.push(`${twoDigits(thousand)} THOUSAND`);
    if (rest) parts.push(threeDigits(rest));
    return parts.join(' ');
  };

  const rounded = round2(Math.max(0, Number(amount) || 0));
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  if (paise > 0) {
    return `${convertInt(rupees)} RS AND ${twoDigits(paise)} PAISE /`;
  }
  return `${convertInt(rupees)} RS /`;
};

// Reusable SAPP Creation GST Invoice Markup (matching printed bill layout)
const GstInvoiceSheet = React.forwardRef(({ bill }, ref) => {
  if (!bill) return null;

  const items = bill.items || [];
  const totals = {
    total: round2(bill.total ?? 0),
    discount: round2(bill.discount ?? 0),
    taxableAmount: round2(bill.taxableAmount ?? Math.max(0, (bill.total ?? 0) - (bill.discount ?? 0))),
    gstPercentage: Number(bill.gstPercentage ?? 18),
    gstAmount: round2(bill.gstAmount ?? 0),
    grandTotal: round2(bill.grandTotal ?? 0),
  };

  const halfGstRate = round2(totals.gstPercentage / 2);
  const cgstAmount = round2(totals.gstAmount / 2);
  const sgstAmount = round2(totals.gstAmount - cgstAmount);

  const monoFont = '"Courier New", Courier, monospace';
  const oliveFrame = '#9db92a';
  const oliveBadge = '#8ba325';
  const creamBg = '#f3efcf';
  const darkOlive = '#2c2f14';

  return (
    <div
      ref={ref}
      style={{
        width: '794px',
        minHeight: '1080px',
        backgroundColor: oliveFrame,
        padding: '18px 18px 14px 18px',
        fontFamily: 'Georgia, "Times New Roman", serif',
        color: '#111111',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
    >
      {/* Cream Inner Bill Sheet */}
      <div
        style={{
          backgroundColor: creamBg,
          border: `1px solid ${darkOlive}`,
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          padding: '14px 18px 12px 18px',
          boxSizing: 'border-box',
        }}
      >
        {/* Top Header Row: GST No | SAPP Creation Logo | Cell & PH */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '4px',
          }}
        >
          <div
            style={{
              width: '28%',
              textAlign: 'center',
              fontWeight: 'bold',
              fontSize: '15px',
              lineHeight: '1.35',
              paddingTop: '10px',
            }}
          >
            <div>GST No:</div>
            <div style={{ letterSpacing: '0.3px' }}>33CAPPP6674J1ZZ</div>
          </div>

          <div style={{ width: '44%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <svg width="218" height="62" viewBox="0 0 218 62" xmlns="http://www.w3.org/2000/svg" aria-label="SAPP">
              <defs>
                <filter id="sappCircleShadow" x="-10%" y="-10%" width="125%" height="130%">
                  <feDropShadow dx="1" dy="2" stdDeviation="1.5" floodColor="#552211" floodOpacity="0.4" />
                </filter>
                <linearGradient id="sappGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ee683f" />
                  <stop offset="100%" stopColor="#d94222" />
                </linearGradient>
              </defs>
              {[
                { cx: 34, label: 'S' },
                { cx: 83, label: 'A' },
                { cx: 132, label: 'P' },
                { cx: 181, label: 'P' },
              ].map((c) => (
                <g key={c.cx} filter="url(#sappCircleShadow)">
                  <circle cx={c.cx} cy="30" r="25.5" fill="url(#sappGrad)" stroke="#a8331a" strokeWidth="1" />
                  <text
                    x={c.cx}
                    y="40.5"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="30"
                    fontWeight="500"
                    fontFamily="Arial, Helvetica, sans-serif"
                  >
                    {c.label}
                  </text>
                </g>
              ))}
            </svg>
            <div
              style={{
                color: '#c93822',
                fontFamily: '"Brush Script MT", "Segoe Script", cursive',
                fontSize: '30px',
                fontWeight: 'bold',
                lineHeight: '0.9',
                marginTop: '-4px',
                marginBottom: '4px',
              }}
            >
              Creation
            </div>
          </div>

          <div
            style={{
              width: '28%',
              textAlign: 'right',
              fontWeight: 'bold',
              fontSize: '14px',
              lineHeight: '1.35',
              paddingTop: '6px',
            }}
          >
            <div style={{ textAlign: 'center', marginLeft: 'auto', display: 'inline-block' }}>
              <div>Cell:</div>
              <div>+91 88833 72047</div>
              <div style={{ fontSize: '13px' }}>PH: 0431-4010547</div>
            </div>
          </div>
        </div>

        {/* Tagline & Address */}
        <div style={{ textAlign: 'center', marginBottom: '6px' }}>
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: 'bold',
              letterSpacing: '1.2px',
              color: '#1b1d0f',
              fontFamily: '"Trebuchet MS", Arial, sans-serif',
            }}
          >
            THE SUPERLATIVE WEDDING SHOP IN TRICHY
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#1b1d0f',
              letterSpacing: '0.2px',
              marginTop: '2px',
              fontFamily: 'Arial, Helvetica, sans-serif',
            }}
          >
            NO.3/4, SHOP NO.3, 1ST FLOOR, ALAMTOWER, ALLIMAL ST, TRICHY - 8. TAMILNADU
          </div>
        </div>

        {/* CASH / CREDIT BILL pill */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2px', marginBottom: '10px' }}>
          <div
            style={{
              backgroundColor: oliveBadge,
              color: '#ffffff',
              fontWeight: 'bold',
              fontStyle: 'italic',
              fontSize: '13px',
              letterSpacing: '0.8px',
              padding: '3px 22px',
              borderRadius: '999px',
              fontFamily: 'Arial, Helvetica, sans-serif',
            }}
          >
            CASH / CREDIT BILL
          </div>
        </div>

        {/* Metadata Block */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            fontFamily: monoFont,
            fontSize: '14.5px',
            fontWeight: 'bold',
            lineHeight: '1.55',
            marginBottom: '10px',
          }}
        >
          <div style={{ width: '62%' }}>
            <div style={{ display: 'flex' }}>
              <span style={{ width: '90px', flexShrink: 0 }}>Bill NO</span>
              <span style={{ marginRight: '8px' }}>:</span>
              <span>{bill.billNumber}</span>
            </div>
            <div style={{ display: 'flex' }}>
              <span style={{ width: '90px', flexShrink: 0 }}>NAME</span>
              <span style={{ marginRight: '8px' }}>:</span>
              <span>{bill.companyName}</span>
            </div>
            {bill.companyGstNumber && (
              <div style={{ display: 'flex', marginTop: '6px' }}>
                <span style={{ width: '90px', flexShrink: 0 }}>GSTNo</span>
                <span style={{ marginRight: '8px' }}>:</span>
                <span>{bill.companyGstNumber}</span>
              </div>
            )}
          </div>

          <div style={{ width: '36%' }}>
            <div style={{ display: 'flex' }}>
              <span style={{ width: '78px', flexShrink: 0 }}>DATE</span>
              <span style={{ marginRight: '8px' }}>:</span>
              <span>{formatBillDateDash(bill.billDate || bill.createdAt)}</span>
            </div>
            <div style={{ display: 'flex' }}>
              <span style={{ width: '78px', flexShrink: 0 }}>Mobile</span>
              <span style={{ marginRight: '8px' }}>:</span>
              <span>{bill.phoneNumber || '-'}</span>
            </div>
          </div>
        </div>

        {/* Items Table (clean top/bottom horizontal lines like printed bill) */}
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', fontFamily: monoFont }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14.5px' }}>
            <thead>
              <tr
                style={{
                  borderTop: '1.5px solid #222222',
                  borderBottom: '1.5px solid #222222',
                  fontWeight: 'bold',
                }}
              >
                <th style={{ padding: '5px 4px', textAlign: 'left', width: '9%' }}>SlNo</th>
                <th style={{ padding: '5px 6px', textAlign: 'left', width: '53%' }}>ITEMS</th>
                <th style={{ padding: '5px 6px', textAlign: 'right', width: '12%' }}>RATE</th>
                <th style={{ padding: '5px 6px', textAlign: 'right', width: '10%' }}>QTY</th>
                <th style={{ padding: '5px 4px', textAlign: 'right', width: '16%' }}>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => {
                const itemLabel = [it.item, it.description].filter(Boolean).join(' - ');
                return (
                  <tr key={it._id || idx} style={{ verticalAlign: 'top', fontWeight: 'bold' }}>
                    <td style={{ padding: '8px 4px', textAlign: 'left' }}>{it.serialNumber || idx + 1}</td>
                    <td style={{ padding: '8px 6px', textAlign: 'left', whiteSpace: 'pre-wrap' }}>
                      <div>{itemLabel || '-'}</div>
                      {it.hsnCode && (
                        <div style={{ fontSize: '12px', fontWeight: 'normal', color: '#333' }}>
                          HSN: {it.hsnCode}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '8px 6px', textAlign: 'right' }}>{formatAmount2(it.rate)}</td>
                    <td style={{ padding: '8px 6px', textAlign: 'right' }}>{it.quantity}</td>
                    <td style={{ padding: '8px 4px', textAlign: 'right' }}>{formatAmount2(it.amount)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Blank space matching physical bill */}
          <div style={{ flexGrow: 1, minHeight: '280px' }} />

          {/* Totals Section */}
          <div
            style={{
              borderTop: '1.5px solid #222222',
              paddingTop: '10px',
              paddingBottom: '10px',
              display: 'flex',
              justifyContent: 'flex-end',
              fontFamily: monoFont,
              fontSize: '15px',
              fontWeight: 'bold',
              lineHeight: '1.55',
            }}
          >
            <div style={{ width: '360px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>SUB TOTAL :</span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(totals.total)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>DISCOUNT :</span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(totals.discount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>After Discount :</span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(totals.taxableAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>
                  CGST % {formatAmount2(halfGstRate)} :
                </span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(cgstAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>
                  SGST % {formatAmount2(halfGstRate)} :
                </span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(sgstAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ width: '190px', textAlign: 'right' }}>TOTAL :</span>
                <span style={{ width: '150px', textAlign: 'right' }}>{formatAmount2(totals.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Grand Total, In Words, Terms & Email */}
          <div style={{ borderTop: '1.5px solid #222222', paddingTop: '8px', fontFamily: monoFont }}>
            <div style={{ fontSize: '21px', fontWeight: 'bold', letterSpacing: '0.5px', marginBottom: '4px' }}>
              <span>TOTAL-</span>
              <span style={{ marginLeft: '14px' }}>{formatAmount2(totals.grandTotal)}</span>
            </div>

            <div style={{ fontSize: '13.5px', fontWeight: 'bold', marginBottom: '8px' }}>
              <span>IN WORDS :</span>
              <span style={{ marginLeft: '12px' }}>{numberToIndianWords(totals.grandTotal)}</span>
            </div>

            <div style={{ fontSize: '13px', fontWeight: 'bold', lineHeight: '1.4', marginBottom: '12px' }}>
              <div style={{ textDecoration: 'underline', marginBottom: '2px' }}>Terms &amp; conditions</div>
              <div>Once Goods sold cannot be taken back or Exchange</div>
              <div>No Colour Guarantee</div>
              <div>Once you confirm the Proof is Correct we dont take any correction responsibility</div>
            </div>

            <div
              style={{
                textAlign: 'center',
                fontFamily: '"Brush Script MT", "Segoe Script", cursive',
                fontSize: '18px',
                fontWeight: 'bold',
                color: '#1b1d0f',
                display: 'flex',
                justifyContent: 'center',
                gap: '24px',
                paddingBottom: '4px',
              }}
            >
              <span>www.sappcreation.com</span>
              <span>e.mail: sappcreation.tpj@gmail.com</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Olive Services Footer */}
      <div
        style={{
          color: '#ffffff',
          textAlign: 'center',
          fontSize: '13px',
          fontWeight: 'bold',
          lineHeight: '1.4',
          paddingTop: '10px',
          fontFamily: '"Trebuchet MS", Arial, sans-serif',
        }}
      >
        <div>Our Services: Wedding Invitations, Multicolor Designing,</div>
        <div>VIP Visiting Card, Id Cards, Bags &amp; Offset Printing, Notice, Flex, Calender &amp; Photo Frame Gifts.</div>
      </div>
    </div>
  );
});

// Isolated Modal Form so typing stays fast and responsive
const GstBillModal = React.memo(({ show, onHide, editingBill, nextBillNumber, jobTypes, companyByPhone, onSaved }) => {
  const [companyName, setCompanyName] = useState('');
  const [companyGstNumber, setCompanyGstNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);
  const [discount, setDiscount] = useState('0');
  const [gstPercentage, setGstPercentage] = useState('18');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [phoneSuggestions, setPhoneSuggestions] = useState([]);
  const [showPhoneSuggestions, setShowPhoneSuggestions] = useState(false);

  useEffect(() => {
    if (show) {
      if (editingBill) {
        setCompanyName(editingBill.companyName || '');
        setCompanyGstNumber(editingBill.companyGstNumber || '');
        setPhoneNumber(editingBill.phoneNumber || '');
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
        setCompanyGstNumber('');
        setPhoneNumber('');
        setItems([createEmptyItem()]);
        setDiscount('0');
        setGstPercentage('18');
      }
      setError('');
      setIsSaving(false);
      setPhoneSuggestions([]);
      setShowPhoneSuggestions(false);
    }
  }, [show, editingBill]);

  const totals = calculateBillTotals(items, discount, gstPercentage);

  const handlePhoneChange = (e) => {
    const val = e.target.value;
    setPhoneNumber(val);

    const digits = normalizePhone(val);
    if (digits.length > 0 && companyByPhone) {
      const matches = [];
      for (const [savedDigits, info] of companyByPhone.entries()) {
        if (savedDigits.includes(digits)) {
          matches.push(info);
          if (matches.length >= 8) break;
        }
      }
      setPhoneSuggestions(matches);
      setShowPhoneSuggestions(matches.length > 0);
    } else {
      setPhoneSuggestions([]);
      setShowPhoneSuggestions(false);
    }

    if (digits.length >= 6 && companyByPhone && companyByPhone.has(digits)) {
      const matched = companyByPhone.get(digits);
      if (matched.companyName) {
        setCompanyName(matched.companyName);
      }
      if (matched.companyGstNumber) {
        setCompanyGstNumber(matched.companyGstNumber);
      }
    }
  };

  const handleSelectPhoneSuggestion = (suggestion) => {
    setPhoneNumber(suggestion.phoneNumber || '');
    if (suggestion.companyName) {
      setCompanyName(suggestion.companyName);
    }
    if (suggestion.companyGstNumber) {
      setCompanyGstNumber(suggestion.companyGstNumber);
    }
    setShowPhoneSuggestions(false);
  };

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
      companyGstNumber: companyGstNumber.trim().toUpperCase(),
      phoneNumber: phoneNumber.trim(),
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
            <div className="col-md-6 position-relative">
              <Form.Label className="fw-semibold">Company Mobile Number</Form.Label>
              <Form.Control
                type="tel"
                autoComplete="off"
                placeholder="e.g. 98765 43210"
                value={phoneNumber}
                onChange={handlePhoneChange}
                onFocus={() => {
                  if (phoneSuggestions.length > 0) setShowPhoneSuggestions(true);
                }}
                onBlur={() => setTimeout(() => setShowPhoneSuggestions(false), 200)}
                className="bg-light"
              />
              {showPhoneSuggestions && (
                <ul
                  className="list-group position-absolute w-100 shadow-sm"
                  style={{ zIndex: 1000, marginTop: '2px', maxHeight: '220px', overflowY: 'auto' }}
                >
                  {phoneSuggestions.map((suggestion) => (
                    <li
                      key={suggestion.digits}
                      className="list-group-item list-group-item-action py-2"
                      style={{ cursor: 'pointer' }}
                      onMouseDown={() => handleSelectPhoneSuggestion(suggestion)}
                    >
                      <div className="fw-bold">{suggestion.phoneNumber}</div>
                      <small className="text-muted">
                        {suggestion.companyName}
                        {suggestion.companyGstNumber ? ` - ${suggestion.companyGstNumber}` : ''}
                      </small>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="col-md-6">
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
            <div className="col-md-6">
              <Form.Label className="fw-semibold">Company&apos;s GST Number</Form.Label>
              <Form.Control
                type="text"
                placeholder="e.g. 33ABCDE1234F1Z5"
                value={companyGstNumber}
                onChange={(e) => setCompanyGstNumber(e.target.value.toUpperCase())}
                className="bg-light"
              />
            </div>
            <div className="col-md-6">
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
                  html, body { margin: 0; padding: 0; background: #fff; }
                  body { display: flex; justify-content: center; align-items: flex-start; }
                  img { width: 100%; max-width: 148mm; height: auto; display: block; }
                  @media print {
                    @page { size: A5 portrait; margin: 0; }
                    html, body { width: 148mm; height: 210mm; margin: 0; padding: 0; }
                    img { width: 148mm; height: 210mm; object-fit: contain; }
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

  const companyByPhone = useMemo(() => {
    const map = new Map();
    for (const bill of bills) {
      const digits = normalizePhone(bill.phoneNumber);
      if (!digits) continue;
      const existing = map.get(digits);
      if (!existing) {
        map.set(digits, {
          digits,
          phoneNumber: bill.phoneNumber || '',
          companyName: bill.companyName || '',
          companyGstNumber: bill.companyGstNumber || '',
        });
      } else if (!existing.companyGstNumber && bill.companyGstNumber) {
        existing.companyGstNumber = bill.companyGstNumber;
      }
    }
    return map;
  }, [bills]);

  const filteredBills = bills.filter((bill) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    const matchesCompany = (bill.companyName || '').toLowerCase().includes(q);
    const matchesCompanyGst = (bill.companyGstNumber || '').toLowerCase().includes(q);
    const matchesPhone = (bill.phoneNumber || '').toLowerCase().includes(q);
    const matchesNumber = String(bill.billNumber || '').includes(q);
    const matchesItem = (bill.items || []).some(
      (it) =>
        (it.item || '').toLowerCase().includes(q) ||
        (it.description || '').toLowerCase().includes(q) ||
        (it.hsnCode || '').toLowerCase().includes(q)
    );
    return matchesCompany || matchesCompanyGst || matchesPhone || matchesNumber || matchesItem;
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
                      <th>Number</th>
                      <th>Company Name</th>
                      <th>GST Number</th>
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
                        <td className="text-muted small">{bill.phoneNumber || '-'}</td>
                        <td className="fw-semibold">{bill.companyName}</td>
                        <td className="text-muted small">{bill.companyGstNumber || '-'}</td>
                        <td className="text-muted small text-nowrap">{formatDateDisplay(bill.billDate || bill.createdAt)}</td>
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
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(3, auto)',
                              gap: '4px',
                              justifyContent: 'center',
                            }}
                          >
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
                      <div>Company Mobile Number: {bill.phoneNumber || '-'}</div>
                      <div>Company&apos;s GST Number: {bill.companyGstNumber || '-'}</div>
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
        companyByPhone={companyByPhone}
        onSaved={handleSaved}
      />

      {/* View Invoice Modal */}
      <Modal
        show={Boolean(viewBill)}
        onHide={() => setViewBill(null)}
        centered
        contentClassName="border-0 rounded-4 shadow-lg"
      >
        <Modal.Header closeButton className="border-0 pb-2">
          <Modal.Title className="fw-bold fs-5">
            GST Invoice #{viewBill?.billNumber}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex justify-content-center align-items-center bg-light p-2 overflow-hidden">
          {viewBill && (() => {
            const availW = typeof window !== 'undefined' ? Math.min(window.innerWidth - 48, 460) : 440;
            const availH = typeof window !== 'undefined' ? Math.max(window.innerHeight - 190, 360) : 560;
            const scale = Math.min(availW / 794, availH / 1080, 0.56);
            return (
              <div
                style={{
                  width: `${Math.round(794 * scale)}px`,
                  height: `${Math.round(1080 * scale)}px`,
                  boxShadow: '0 4px 18px rgba(0,0,0,0.12)',
                  overflow: 'hidden',
                  backgroundColor: '#9db92a',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: '794px',
                    transform: `scale(${scale})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <GstInvoiceSheet bill={viewBill} />
                </div>
              </div>
            );
          })()}
        </Modal.Body>
        <Modal.Footer className="border-0 pt-2">
          <Button variant="light" size="sm" onClick={() => setViewBill(null)}>
            Close
          </Button>
          {viewBill && (
            <>
              <Button variant="outline-dark" size="sm" onClick={() => handlePrint(viewBill)}>
                <Printer size={15} className="me-1" /> Print
              </Button>
              <Button variant="primary" size="sm" onClick={() => handleDownload(viewBill)}>
                <Download size={15} className="me-1" /> Download PNG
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
