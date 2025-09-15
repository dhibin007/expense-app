// Simple PWA app script using localStorage for persistence and SheetJS for export
const STORAGE_KEY = "finance_entries_v1";
let entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

const form = document.getElementById("entryForm");
const txTable = document.querySelector("#txTable tbody");
const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const applyFilter = document.getElementById("applyFilter");

function render(filter) {
  txTable.innerHTML = "";
  let sorted = entries.slice().sort((a,b)=> new Date(a.date) - new Date(b.date));
  if(filter) {
    if(filter.from) sorted = sorted.filter(e=> new Date(e.date) >= new Date(filter.from));
    if(filter.to) sorted = sorted.filter(e=> new Date(e.date) <= new Date(filter.to));
    if(filter.project) sorted = sorted.filter(e=> e.project && e.project.toLowerCase().includes(filter.project.toLowerCase()));
  }
  let balance = 0;
  sorted.forEach(e=>{
    balance += (Number(e.credit)||0) - (Number(e.debit)||0);
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${e.date}</td><td>${escapeHtml(e.description)}</td><td>${formatNum(e.credit)}</td><td>${formatNum(e.debit)}</td><td>${formatNum(balance)}</td><td>${escapeHtml(e.project)}</td>`;
    txTable.appendChild(tr);
  });
}

function formatNum(n){ return n ? Number(n).toFixed(2) : ""; }
function escapeHtml(s){ if(!s) return ""; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

form.addEventListener("submit", e=>{
  e.preventDefault();
  const date = document.getElementById("date").value || new Date().toISOString().slice(0,10);
  const description = document.getElementById("description").value;
  const credit = document.getElementById("credit").value;
  const debit = document.getElementById("debit").value;
  const project = document.getElementById("project").value;
  entries.push({date,description,credit,debit,project});
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  form.reset();
  render(currentFilter);
});

clearBtn.addEventListener("click", ()=>{
  if(confirm("Clear all entries?")) {
    entries = [];
    localStorage.removeItem(STORAGE_KEY);
    render();
  }
});

let currentFilter = null;
applyFilter.addEventListener("click", ()=>{
  const from = document.getElementById("fromDate").value;
  const to = document.getElementById("toDate").value;
  const project = document.getElementById("filterProject").value;
  currentFilter = {from: from||null, to: to||null, project: project||null};
  render(currentFilter);
});

exportBtn.addEventListener("click", ()=>{
  // Build worksheet rows in same order as screenshot: Date, Description, credit, debit, balance, PROJECT NAME
  let sorted = entries.slice().sort((a,b)=> new Date(a.date) - new Date(b.date));
  if(currentFilter) {
    if(currentFilter.from) sorted = sorted.filter(e=> new Date(e.date) >= new Date(currentFilter.from));
    if(currentFilter.to) sorted = sorted.filter(e=> new Date(e.date) <= new Date(currentFilter.to));
    if(currentFilter.project) sorted = sorted.filter(e=> e.project && e.project.toLowerCase().includes(currentFilter.project.toLowerCase()));
  }
  const ws_data = [["Date","Description","credit","debit","balance","PROJECT NAME"]];
  let balance = 0;
  sorted.forEach(e=>{
    balance += (Number(e.credit)||0) - (Number(e.debit)||0);
    ws_data.push([e.date, e.description || "", e.credit || "", e.debit || "", balance.toFixed(2), e.project || ""]);
  });
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(ws_data);
  XLSX.utils.book_append_sheet(wb, ws, "Report");
  const name = `finance_report_${new Date().toISOString().slice(0,10)}.xlsx`;
  XLSX.writeFile(wb, name);
});

// Initialize date field to today
document.getElementById("date").value = new Date().toISOString().slice(0,10);
render();

// Simple PWA install prompt handling (optional)
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  // you could show a custom install button to prompt later
});
