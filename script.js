const STORAGE_KEY = 'agenda_diarias_dentista_v1';
let currentDate = new Date();
let selectedDateKey = null;

// Carrega dados salvos do navegador
function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : {};
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function formatDateKey(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function calculateMinutes(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let diff = (eh * 60 + em) - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

// Valor da diária: mais de 5 horas = R$ 100; 5 horas ou menos = R$ 50
function calculateValue(minutes) {
  return minutes > 5 * 60 ? 100 : 50;
}

function formatMoney(value) {
  return `R$ ${value}`;
}

function formatHours(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

function renderCalendar() {
  const data = loadData();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric'
  });
  document.getElementById('monthYear').textContent = monthName;

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const grid = document.getElementById('daysGrid');
  grid.innerHTML = '';

  // Espaços vazios antes do dia 1
  for (let i = 0; i < firstDayOfMonth; i++) {
    const empty = document.createElement('div');
    empty.className = 'day empty';
    grid.appendChild(empty);
  }

  const today = new Date();
  let workedDaysCount = 0;
  let totalMinutesMonth = 0;
  let totalMoneyMonth = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const key = formatDateKey(year, month, day);
    const record = data[key];

    const cell = document.createElement('div');
    cell.className = 'day';

    if (
      day === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    ) {
      cell.classList.add('today');
    }

    const num = document.createElement('div');
    num.className = 'day-number';
    num.textContent = day;
    cell.appendChild(num);

    if (record && record.worked) {
      cell.classList.add('worked');
      workedDaysCount++;
      const mins = calculateMinutes(record.start, record.end);
      totalMinutesMonth += mins;
      const dayValue = calculateValue(mins);
      totalMoneyMonth += dayValue;

      const info = document.createElement('div');
      info.className = 'day-info';
      info.innerHTML = `${record.start} – ${record.end}<br>${formatHours(mins)}<br>${formatMoney(dayValue)}`;
      cell.appendChild(info);
    } else {
      const hint = document.createElement('div');
      hint.className = 'day-hint';
      hint.textContent = '+ marcar';
      cell.appendChild(hint);
    }

    cell.addEventListener('click', () => openModal(year, month, day));
    grid.appendChild(cell);
  }

  document.getElementById('totalDays').textContent = workedDaysCount;
  document.getElementById('totalHours').textContent = formatHours(totalMinutesMonth);
  document.getElementById('totalMoney').textContent = formatMoney(totalMoneyMonth);
}

// Modal
const modalOverlay = document.getElementById('modalOverlay');
const workedCheck = document.getElementById('workedCheck');
const timeFields = document.getElementById('timeFields');
const startTimeInput = document.getElementById('startTime');
const endTimeInput = document.getElementById('endTime');
const deleteBtn = document.getElementById('deleteBtn');

function openModal(year, month, day) {
  selectedDateKey = formatDateKey(year, month, day);
  const data = loadData();
  const record = data[selectedDateKey];

  const displayDate = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
  document.getElementById('modalTitle').textContent = `Dia ${displayDate}`;

  if (record && record.worked) {
    workedCheck.checked = true;
    startTimeInput.value = record.start || '08:00';
    endTimeInput.value = record.end || '18:00';
    deleteBtn.style.display = 'inline-block';
  } else {
    workedCheck.checked = true;
    startTimeInput.value = '08:00';
    endTimeInput.value = '18:00';
    deleteBtn.style.display = 'none';
  }

  timeFields.style.display = workedCheck.checked ? 'block' : 'none';
  modalOverlay.classList.add('active');
}

function closeModal() {
  modalOverlay.classList.remove('active');
  selectedDateKey = null;
}

workedCheck.addEventListener('change', () => {
  timeFields.style.display = workedCheck.checked ? 'block' : 'none';
});

document.getElementById('saveBtn').addEventListener('click', () => {
  if (!selectedDateKey) return;
  const data = loadData();

  if (workedCheck.checked) {
    data[selectedDateKey] = {
      worked: true,
      start: startTimeInput.value,
      end: endTimeInput.value
    };
  } else {
    delete data[selectedDateKey];
  }

  saveData(data);
  closeModal();
  renderCalendar();
});

deleteBtn.addEventListener('click', () => {
  if (!selectedDateKey) return;
  const data = loadData();
  delete data[selectedDateKey];
  saveData(data);
  closeModal();
  renderCalendar();
});

document.getElementById('cancelBtn').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

// Navegação de meses
document.getElementById('prevMonth').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
});

document.getElementById('nextMonth').addEventListener('click', () => {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
});

// Exportar CSV do mês atual
document.getElementById('exportCsv').addEventListener('click', () => {
  const data = loadData();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let csv = 'Data;Entrada;Saida;Horas Trabalhadas\n';
  for (let day = 1; day <= daysInMonth; day++) {
    const key = formatDateKey(year, month, day);
    const rec = data[key];
    if (rec && rec.worked) {
      const brDate = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
      const mins = calculateMinutes(rec.start, rec.end);
      csv += `${brDate};${rec.start};${rec.end};${formatHours(mins)}\n`;
    }
  }

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `diarias-${year}-${String(month + 1).padStart(2, '0')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// Sair: apaga o aviso de login e volta para a tela de login
document.getElementById('logoutBtn').addEventListener('click', () => {
  sessionStorage.removeItem('agenda_logado');
  window.location.replace('login.html');
});

// Inicializa
renderCalendar();