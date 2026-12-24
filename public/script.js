/**
 * Student Record Management System — Frontend Script
 * Connects to the Express REST API and handles all CRUD operations.
 */

'use strict';

/* ═══════════════════════════════════════════════════════════════
   CONFIGURATION
   ═══════════════════════════════════════════════════════════════ */
const API_BASE = '/api/students';

/* ═══════════════════════════════════════════════════════════════
   DOM REFERENCES
   ═══════════════════════════════════════════════════════════════ */
const studentForm      = document.getElementById('studentForm');
const mongoIdInput     = document.getElementById('mongoId');
const formTitle        = document.getElementById('formTitle');
const formIcon         = document.getElementById('formIcon');
const submitBtn        = document.getElementById('submitBtn');
const submitBtnText    = document.getElementById('submitBtnText');
const submitBtnIcon    = document.getElementById('submitBtnIcon');
const cancelEditBtn    = document.getElementById('cancelEditBtn');
const resetBtn         = document.getElementById('resetBtn');

const searchInput      = document.getElementById('searchInput');
const clearSearchBtn   = document.getElementById('clearSearchBtn');
const addSampleBtn     = document.getElementById('addSampleBtn');

const spinner          = document.getElementById('spinner');
const tableWrap        = document.getElementById('tableWrap');
const studentTableBody = document.getElementById('studentTableBody');
const emptyState       = document.getElementById('emptyState');
const emptyMsg         = document.getElementById('emptyMsg');

const totalStudentsEl  = document.getElementById('totalStudents');
const totalDeptsEl     = document.getElementById('totalDepts');
const avgMarksEl       = document.getElementById('avgMarks');
const topScorerEl      = document.getElementById('topScorer');

const deleteModal      = document.getElementById('deleteModal');
const deleteModalMsg   = document.getElementById('deleteModalMsg');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
const cancelDeleteBtn  = document.getElementById('cancelDeleteBtn');

const toast            = document.getElementById('toast');
const dbIndicator      = document.getElementById('dbIndicator');
const dbStatusText     = document.getElementById('dbStatusText');

/* ═══════════════════════════════════════════════════════════════
   STATE
   ═══════════════════════════════════════════════════════════════ */
let allStudents  = [];      // cached list from last fetch
let editMode     = false;   // true when editing an existing record
let deleteTarget = null;    // MongoDB _id of the record to delete
let searchTimer  = null;    // debounce timer for search

/* ═══════════════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
   ═══════════════════════════════════════════════════════════════ */
let toastTimer = null;

/**
 * Show a toast message.
 * @param {string} message  - Text to display
 * @param {'success'|'error'|'info'} type - Style variant
 * @param {number} duration - Auto-hide delay in ms (default 3500)
 */
function showToast(message, type = 'info', duration = 3500) {
  clearTimeout(toastTimer);

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;

  // Force reflow so transition plays even if re-triggering
  void toast.offsetWidth;
  toast.classList.add('show');

  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

/* ═══════════════════════════════════════════════════════════════
   DB STATUS CHECK
   ═══════════════════════════════════════════════════════════════ */
async function checkDbStatus() {
  try {
    const res  = await fetch('/api/health');
    const data = await res.json();
    if (data.dbStatus === 'connected') {
      dbIndicator.className = 'db-indicator connected';
      dbStatusText.textContent = 'DB Connected';
    } else {
      dbIndicator.className = 'db-indicator disconnected';
      dbStatusText.textContent = 'DB Disconnected';
    }
  } catch {
    dbIndicator.className = 'db-indicator disconnected';
    dbStatusText.textContent = 'Server Offline';
  }
}

/* ═══════════════════════════════════════════════════════════════
   UTILITY HELPERS
   ═══════════════════════════════════════════════════════════════ */

/** Convert numeric marks to a letter grade. */
function getGrade(marks) {
  if (marks >= 90) return 'O';   // Outstanding
  if (marks >= 80) return 'A';
  if (marks >= 70) return 'B';
  if (marks >= 60) return 'C';
  if (marks >= 50) return 'D';
  return 'F';
}

/** Return a colour for the marks progress bar. */
function getMarksColor(marks) {
  if (marks >= 80) return '#34d399';
  if (marks >= 60) return '#4f8ef7';
  if (marks >= 40) return '#fbbf24';
  return '#f87171';
}

/** Update the four dashboard stat cards. */
function updateDashboard(students) {
  totalStudentsEl.textContent = students.length;

  const depts = new Set(students.map((s) => s.department));
  totalDeptsEl.textContent = depts.size;

  if (students.length > 0) {
    const avg = students.reduce((sum, s) => sum + s.marks, 0) / students.length;
    avgMarksEl.textContent = avg.toFixed(1);

    const top = students.reduce((best, s) => (s.marks > best.marks ? s : best), students[0]);
    topScorerEl.textContent = `${top.fullName} (${top.marks})`;
  } else {
    avgMarksEl.textContent  = '—';
    topScorerEl.textContent = '—';
  }
}

/* ═══════════════════════════════════════════════════════════════
   RENDER TABLE
   ═══════════════════════════════════════════════════════════════ */

/** Render the students array into the HTML table. */
function renderTable(students) {
  studentTableBody.innerHTML = '';

  if (students.length === 0) {
    tableWrap.style.display = 'none';
    emptyState.style.display = 'flex';
    return;
  }

  tableWrap.style.display  = 'block';
  emptyState.style.display = 'none';

  students.forEach((student, index) => {
    const grade     = getGrade(student.marks);
    const barColor  = getMarksColor(student.marks);

    const row = document.createElement('tr');
    row.setAttribute('data-id', student._id);
    row.innerHTML = `
      <td>${index + 1}</td>
      <td><strong>${escapeHtml(student.studentId)}</strong></td>
      <td>${escapeHtml(student.fullName)}</td>
      <td><a href="mailto:${escapeHtml(student.email)}" style="color:var(--clr-blue);text-decoration:none">${escapeHtml(student.email)}</a></td>
      <td>${escapeHtml(student.phone)}</td>
      <td>${escapeHtml(student.department)}</td>
      <td>Year ${student.year}</td>
      <td>
        <div class="marks-cell">
          <span>${student.marks}/100</span>
          <div class="marks-bar-bg">
            <div class="marks-bar-fill" style="width:${student.marks}%;background:${barColor}"></div>
          </div>
        </div>
      </td>
      <td><span class="grade-badge grade-${grade}">${grade}</span></td>
      <td>
        <div class="actions-cell">
          <button class="btn-edit"   data-id="${student._id}" title="Edit student">✏️ Edit</button>
          <button class="btn-delete" data-id="${student._id}" title="Delete student">🗑️ Delete</button>
        </div>
      </td>
    `;
    studentTableBody.appendChild(row);
  });

  // Attach action listeners after rendering
  attachActionListeners();
}

/** Simple HTML-escape to prevent XSS. */
function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ═══════════════════════════════════════════════════════════════
   FETCH ALL STUDENTS (READ)
   ═══════════════════════════════════════════════════════════════ */

/** Load students from the API, optionally filtered by search term. */
async function fetchStudents(search = '') {
  spinner.style.display      = 'flex';
  tableWrap.style.display    = 'none';
  emptyState.style.display   = 'none';

  try {
    const url = search ? `${API_BASE}?search=${encodeURIComponent(search)}` : API_BASE;
    const res  = await fetch(url);
    const data = await res.json();

    if (!res.ok) throw new Error(data.message || 'Failed to fetch students');

    allStudents = data.data;
    updateDashboard(allStudents);
    renderTable(allStudents);

    if (search && allStudents.length === 0) {
      emptyMsg.textContent = `No students matched "${search}". Try a different search.`;
    } else if (allStudents.length === 0) {
      emptyMsg.textContent = 'No student records exist yet. Add one using the form above!';
    }
  } catch (err) {
    spinner.style.display    = 'none';
    emptyState.style.display = 'flex';
    emptyMsg.textContent     = `Error: ${err.message}`;
    showToast(`Failed to load students: ${err.message}`, 'error');
  } finally {
    spinner.style.display = 'none';
  }
}

/* ═══════════════════════════════════════════════════════════════
   FORM VALIDATION
   ═══════════════════════════════════════════════════════════════ */

/** Validate the student form. Returns true if valid, false otherwise. */
function validateForm() {
  const fields = ['studentId', 'fullName', 'email', 'phone', 'department', 'year', 'marks'];
  let isValid  = true;

  // Clear previous error styles
  fields.forEach((id) => document.getElementById(id).classList.remove('error'));

  const getValue = (id) => document.getElementById(id).value.trim();

  const studentId  = getValue('studentId');
  const fullName   = getValue('fullName');
  const email      = getValue('email');
  const phone      = getValue('phone');
  const department = getValue('department');
  const year       = getValue('year');
  const marksVal   = getValue('marks');

  const setError = (id, msg) => {
    document.getElementById(id).classList.add('error');
    showToast(msg, 'error');
    isValid = false;
  };

  if (!studentId)  { setError('studentId', 'Student ID is required.'); return false; }
  if (!fullName)   { setError('fullName', 'Full name is required.'); return false; }

  if (!email) {
    setError('email', 'Email is required.'); return false;
  } else if (!/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
    setError('email', 'Please enter a valid email address.'); return false;
  }

  if (!phone) {
    setError('phone', 'Phone number is required.'); return false;
  } else if (!/^\d{10}$/.test(phone)) {
    setError('phone', 'Phone must be exactly 10 digits.'); return false;
  }

  if (!department) { setError('department', 'Please select a department.'); return false; }
  if (!year)       { setError('year', 'Please select an academic year.'); return false; }

  if (marksVal === '') {
    setError('marks', 'Marks are required.'); return false;
  } else {
    const m = Number(marksVal);
    if (isNaN(m) || m < 0 || m > 100) {
      setError('marks', 'Marks must be a number between 0 and 100.'); return false;
    }
  }

  return isValid;
}

/* ═══════════════════════════════════════════════════════════════
   FORM SUBMIT → CREATE or UPDATE
   ═══════════════════════════════════════════════════════════════ */
studentForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!validateForm()) return;

  const payload = {
    studentId:  document.getElementById('studentId').value.trim().toUpperCase(),
    fullName:   document.getElementById('fullName').value.trim(),
    email:      document.getElementById('email').value.trim().toLowerCase(),
    phone:      document.getElementById('phone').value.trim(),
    department: document.getElementById('department').value,
    year:       Number(document.getElementById('year').value),
    marks:      Number(document.getElementById('marks').value),
  };

  submitBtn.disabled      = true;
  submitBtnText.textContent = editMode ? 'Updating…' : 'Adding…';

  try {
    let res, data;

    if (editMode) {
      // UPDATE
      const mongoId = mongoIdInput.value;
      res  = await fetch(`${API_BASE}/${mongoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      data = await res.json();
      if (!res.ok) throw new Error(data.message);
      showToast('Student updated successfully! ✅', 'success');
      cancelEdit();
    } else {
      // CREATE
      res  = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      data = await res.json();
      if (!res.ok) throw new Error(data.message);
      showToast('Student added successfully! 🎉', 'success');
      studentForm.reset();
    }

    await fetchStudents(searchInput.value.trim());
  } catch (err) {
    showToast(err.message || 'Something went wrong.', 'error');
  } finally {
    submitBtn.disabled        = false;
    submitBtnText.textContent = editMode ? 'Save Changes' : 'Add Student';
  }
});

/* ═══════════════════════════════════════════════════════════════
   EDIT MODE
   ═══════════════════════════════════════════════════════════════ */

/** Switch the form into "edit" mode and prefill values. */
function enterEditMode(student) {
  editMode = true;

  formIcon.textContent      = '✏️';
  formTitle.textContent     = 'Edit Student';
  submitBtnIcon.textContent = '💾';
  submitBtnText.textContent = 'Save Changes';
  cancelEditBtn.style.display = 'inline-flex';

  mongoIdInput.value                              = student._id;
  document.getElementById('studentId').value     = student.studentId;
  document.getElementById('fullName').value      = student.fullName;
  document.getElementById('email').value         = student.email;
  document.getElementById('phone').value         = student.phone;
  document.getElementById('department').value    = student.department;
  document.getElementById('year').value          = student.year;
  document.getElementById('marks').value         = student.marks;

  // Scroll to form smoothly
  document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Reset form and exit edit mode. */
function cancelEdit() {
  editMode = false;
  studentForm.reset();
  mongoIdInput.value = '';

  formIcon.textContent        = '➕';
  formTitle.textContent       = 'Add New Student';
  submitBtnIcon.textContent   = '➕';
  submitBtnText.textContent   = 'Add Student';
  cancelEditBtn.style.display = 'none';

  // Remove error highlights
  studentForm.querySelectorAll('.error').forEach((el) => el.classList.remove('error'));
}

cancelEditBtn.addEventListener('click', cancelEdit);
resetBtn.addEventListener('click', () => {
  if (editMode) cancelEdit();
});

/* ═══════════════════════════════════════════════════════════════
   DELETE MODAL
   ═══════════════════════════════════════════════════════════════ */

/** Open the delete confirmation modal. */
function openDeleteModal(id, name) {
  deleteTarget             = id;
  deleteModalMsg.textContent = `Are you sure you want to delete "${name}"? This cannot be undone.`;
  deleteModal.style.display  = 'flex';
}

/** Close the delete modal without deleting. */
function closeDeleteModal() {
  deleteModal.style.display = 'none';
  deleteTarget              = null;
}

cancelDeleteBtn.addEventListener('click', closeDeleteModal);

// Close on overlay click
deleteModal.addEventListener('click', (e) => {
  if (e.target === deleteModal) closeDeleteModal();
});

/** Execute the delete API call. */
confirmDeleteBtn.addEventListener('click', async () => {
  if (!deleteTarget) return;

  confirmDeleteBtn.disabled        = true;
  confirmDeleteBtn.textContent     = 'Deleting…';

  try {
    const res  = await fetch(`${API_BASE}/${deleteTarget}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);

    closeDeleteModal();
    showToast(data.message || 'Student deleted.', 'success');
    await fetchStudents(searchInput.value.trim());
  } catch (err) {
    showToast(err.message || 'Delete failed.', 'error');
    closeDeleteModal();
  } finally {
    confirmDeleteBtn.disabled    = false;
    confirmDeleteBtn.textContent = 'Yes, Delete';
  }
});

/* ═══════════════════════════════════════════════════════════════
   TABLE ACTION BUTTON LISTENERS
   ═══════════════════════════════════════════════════════════════ */

/** Attach edit and delete click handlers to table buttons. */
function attachActionListeners() {
  studentTableBody.querySelectorAll('.btn-edit').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id      = btn.getAttribute('data-id');
      const student = allStudents.find((s) => s._id === id);
      if (student) {
        enterEditMode(student);
      } else {
        // Fallback: fetch from API
        try {
          const res  = await fetch(`${API_BASE}/${id}`);
          const data = await res.json();
          if (res.ok) enterEditMode(data.data);
          else showToast(data.message, 'error');
        } catch {
          showToast('Could not load student data.', 'error');
        }
      }
    });
  });

  studentTableBody.querySelectorAll('.btn-delete').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id      = btn.getAttribute('data-id');
      const student = allStudents.find((s) => s._id === id);
      const name    = student ? student.fullName : 'this student';
      openDeleteModal(id, name);
    });
  });
}

/* ═══════════════════════════════════════════════════════════════
   SEARCH WITH DEBOUNCE
   ═══════════════════════════════════════════════════════════════ */
searchInput.addEventListener('input', () => {
  const val = searchInput.value.trim();
  clearSearchBtn.style.display = val ? 'block' : 'none';

  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    fetchStudents(val);
  }, 400); // wait 400 ms after user stops typing
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value            = '';
  clearSearchBtn.style.display = 'none';
  fetchStudents('');
});

/* ═══════════════════════════════════════════════════════════════
   LOAD SAMPLE DATA
   ═══════════════════════════════════════════════════════════════ */
const SAMPLE_STUDENTS = [
  { studentId: 'STU001', fullName: 'Aarav Sharma',    email: 'aarav.sharma@college.edu',   phone: '9876543210', department: 'Computer Science',       year: 3, marks: 88 },
  { studentId: 'STU002', fullName: 'Priya Patel',     email: 'priya.patel@college.edu',    phone: '9876543211', department: 'Information Technology',  year: 2, marks: 92 },
  { studentId: 'STU003', fullName: 'Rohan Mehta',     email: 'rohan.mehta@college.edu',    phone: '9876543212', department: 'Electronics',             year: 4, marks: 75 },
  { studentId: 'STU004', fullName: 'Sneha Desai',     email: 'sneha.desai@college.edu',    phone: '9876543213', department: 'Mechanical',              year: 1, marks: 64 },
  { studentId: 'STU005', fullName: 'Karan Joshi',     email: 'karan.joshi@college.edu',    phone: '9876543214', department: 'Civil',                   year: 3, marks: 55 },
  { studentId: 'STU006', fullName: 'Ananya Reddy',    email: 'ananya.reddy@college.edu',   phone: '9876543215', department: 'Computer Science',        year: 2, marks: 95 },
  { studentId: 'STU007', fullName: 'Vikram Singh',    email: 'vikram.singh@college.edu',   phone: '9876543216', department: 'Electrical',              year: 4, marks: 41 },
  { studentId: 'STU008', fullName: 'Pooja Nair',      email: 'pooja.nair@college.edu',     phone: '9876543217', department: 'Biotechnology',           year: 1, marks: 78 },
];

addSampleBtn.addEventListener('click', async () => {
  addSampleBtn.disabled     = true;
  addSampleBtn.textContent  = '⏳ Loading…';

  let added = 0, skipped = 0;

  for (const s of SAMPLE_STUDENTS) {
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      });
      if (res.ok) added++;
      else        skipped++;   // already exists (duplicate)
    } catch {
      skipped++;
    }
  }

  await fetchStudents('');
  showToast(`Sample data loaded: ${added} added, ${skipped} skipped (duplicates).`, 'info', 4000);
  addSampleBtn.disabled    = false;
  addSampleBtn.textContent = '📥 Load Sample Data';
});

/* ═══════════════════════════════════════════════════════════════
   KEYBOARD SHORTCUT: Escape closes modal
   ═══════════════════════════════════════════════════════════════ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (deleteModal.style.display !== 'none') closeDeleteModal();
    if (editMode) cancelEdit();
  }
});

/* ═══════════════════════════════════════════════════════════════
   INITIALISE ON PAGE LOAD
   ═══════════════════════════════════════════════════════════════ */
(async function init() {
  await checkDbStatus();
  await fetchStudents();
})();
