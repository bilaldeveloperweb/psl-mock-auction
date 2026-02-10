let socket = null;
let currentState = null;
let timerInterval = null;
let bidHistory = [];

function initAuction() {
  const token = getToken();
  socket = io(API_URL, { auth: { token } });

  socket.on('connect', () => {
    console.log('Socket connected');
    setConnStatus(true);
  });

  socket.on('disconnect', () => {
    console.log('Socket disconnected');
    setConnStatus(false);
  });

  socket.on('connect_error', (err) => {
    console.error('Socket connect_error:', err.message);
    setConnStatus(false);
  });

  socket.on('auction:state', (state) => {
    currentState = state;
    renderAuctionState(state);
  });

  socket.on('auction:error', (data) => {
    Swal.fire({ icon: 'error', title: 'Error', text: data.error || 'Auction error', background: '#1a1a2e', color: '#fff', confirmButtonColor: '#00e5ff', timer: 2500, timerProgressBar: true });
  });

  socket.on('bid:error', (data) => {
    Swal.fire({ icon: 'error', title: 'Bid Failed', text: data.error || 'Bid failed', background: '#1a1a2e', color: '#fff', confirmButtonColor: '#00e5ff', timer: 2500, timerProgressBar: true });
  });

  renderBidPanel();
}

function setConnStatus(connected) {
  ['connDot', 'connDotIdle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.className = `connection-dot ${connected ? 'connected' : 'disconnected'}`;
  });
  ['connText', 'connTextIdle'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = connected ? 'Connected' : 'Disconnected';
  });
}

function renderAuctionState(state) {
  const idleEl = document.getElementById('auctionIdle');
  const liveEl = document.getElementById('auctionLive');

  if (state.status === 'IDLE') {
    idleEl.style.display = '';
    liveEl.style.display = 'none';
    document.getElementById('idleTitle').textContent = 'Auction Not Started';
    const user = getUser();
    if (user && user.role === 'admin') {
      document.getElementById('idleMsg').innerHTML = '<button class="btn btn-green" style="font-size:1.1rem;padding:14px 40px;" onclick="adminStartFromSocket()">▶ Start Auction</button>';
    } else {
      document.getElementById('idleMsg').textContent = 'Waiting for the admin to start the auction...';
    }
    return;
  }

  if (state.status === 'ENDED') {
    idleEl.style.display = '';
    liveEl.style.display = 'none';
    document.getElementById('idleTitle').textContent = 'Auction Ended';
    document.getElementById('idleMsg').textContent = 'The auction has concluded. Check Sold & Unsold pages for results.';
    return;
  }

  // RUNNING
  idleEl.style.display = 'none';
  liveEl.style.display = '';

  // Show admin controls if admin
  const adminCtrl = document.getElementById('adminControls');
  if (adminCtrl) {
    const user = getUser();
    adminCtrl.style.display = (user && user.role === 'admin') ? 'flex' : 'none';
  }

  // Round badge
  const roundBadge = document.getElementById('roundBadge');
  roundBadge.textContent = state.round === 'UNSOLD' ? 'UNSOLD ROUND' : 'MAIN ROUND';

  const player = state.activePlayer;
  if (!player) {
    document.getElementById('apName').textContent = 'Loading next player...';
    document.getElementById('apRole').textContent = '—';
    document.getElementById('apCountry').textContent = '—';
    document.getElementById('apBase').textContent = '—';
    document.getElementById('apBidAmount').textContent = '—';
    document.getElementById('apBidTeam').textContent = '';
    stopTimer();
    return;
  }

  document.getElementById('apName').textContent = player.name;
  document.getElementById('apRole').textContent = player.role;
  document.getElementById('apCountry').textContent = player.country;
  document.getElementById('apBase').textContent = `PKR ${Number(player.basePricePkr).toLocaleString()}`;

  if (state.lastBid && state.lastBid.team) {
    document.getElementById('apBidAmount').textContent = `PKR ${Number(state.lastBid.amountPkr).toLocaleString()}`;
    document.getElementById('apBidTeam').innerHTML = `<span style="display:inline-flex;align-items:center;gap:6px;">${teamLogoHtml(state.lastBid.team.name, 28)} ${state.lastBid.team.name}</span>`;

    // Track bid history
    const lastEntry = bidHistory[0];
    if (!lastEntry || lastEntry.amountPkr !== state.lastBid.amountPkr || lastEntry.teamName !== state.lastBid.team.name) {
      bidHistory.unshift({
        teamName: state.lastBid.team.name,
        amountPkr: state.lastBid.amountPkr
      });
      if (bidHistory.length > 20) bidHistory.length = 20;
      renderBidLog();
    }
  } else {
    document.getElementById('apBidAmount').textContent = `PKR ${Number(player.basePricePkr).toLocaleString()}`;
    document.getElementById('apBidTeam').textContent = 'No bids yet';
    bidHistory = [];
    renderBidLog();
  }

  // Timer
  if (state.countdownEndsAt) {
    startTimer(new Date(state.countdownEndsAt));
  } else {
    stopTimer();
    document.getElementById('timerValue').textContent = '10';
    document.getElementById('timerRing').className = 'timer-ring';
  }

  // Update bid buttons
  updateBidAmounts(state);
}

function renderBidPanel() {
  const user = getUser();
  const el = document.getElementById('bidContent');

  if (user.role === 'admin') {
    el.innerHTML = `
      <div style="padding:20px 0;text-align:center;color:var(--text-muted);">
        <p>Admin cannot bid.</p>
        <p style="margin-top:8px;">You are observing the auction.</p>
        <button class="btn btn-green btn-sm" style="margin-top:16px;" onclick="adminStartFromSocket()">▶ Start Auction</button>
      </div>
    `;
    return;
  }

  el.innerHTML = `
    <div class="bid-quick-amounts" id="quickBids" style="display:flex;gap:12px;flex-wrap:wrap;"></div>
  `;
}

function updateBidAmounts(state) {
  const user = getUser();
  if (user.role === 'admin') return;

  const quickEl = document.getElementById('quickBids');
  if (!quickEl) return;

  const player = state.activePlayer;
  if (!player) {
    quickEl.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;">Waiting for player...</div>';
    return;
  }

  const currentBid = state.lastBid?.amountPkr || player.basePricePkr;

  // Two bid buttons: +10 Lakh and +30 Lakh from current bid
  let amounts;
  if (!state.lastBid?.team) {
    amounts = [
      { label: 'Base Price', val: player.basePricePkr },
      { label: '+10 Lakh', val: player.basePricePkr + 1000000 },
    ];
  } else {
    amounts = [
      { label: '+10 Lakh', val: currentBid + 1000000 },
      { label: '+30 Lakh', val: currentBid + 3000000 },
    ];
  }

  quickEl.innerHTML = amounts.map(a =>
    `<button class="btn btn-gold" style="padding:14px 28px;font-size:1rem;flex:1;min-width:120px;" onclick="placeBid(${a.val})">${a.label}<br><span style='font-size:0.8rem;opacity:0.8;'>${formatPkr(a.val)}</span></button>`
  ).join('');
}

function formatPkr(val) {
  const cr = val / 10000000;
  if (cr >= 1) return `${cr.toFixed(2)} Cr`;
  const lakh = val / 100000;
  return `${lakh.toFixed(1)} L`;
}

function placeBid(amountPkr) {
  if (!socket || !socket.connected) {
    Swal.fire({ icon: 'error', title: 'Not Connected', text: 'Socket not connected to server', background: '#1a1a2e', color: '#fff', timer: 2000 });
    return;
  }
  socket.emit('bid:place', { amountPkr });
  Swal.fire({ icon: 'success', title: 'Bid Placed!', text: formatPkr(amountPkr), background: '#1a1a2e', color: '#fff', confirmButtonColor: '#00e5ff', timer: 1200, timerProgressBar: true, showConfirmButton: false });
}

function placeCustomBid() {
  const input = document.getElementById('customBidInput');
  if (!input) return;
  const val = parseInt(input.value, 10);
  if (!val || val <= 0) {
    showToast('Enter a valid amount', 'error');
    return;
  }
  placeBid(val * 1000000);
  input.value = '';
}

function adminStartFromSocket() {
  if (!socket || !socket.connected) {
    Swal.fire({ icon: 'error', title: 'Not Connected', background: '#1a1a2e', color: '#fff', timer: 2000 });
    return;
  }
  Swal.fire({ title: 'Starting Auction...', allowOutsideClick: false, background: '#1a1a2e', color: '#fff', didOpen: () => Swal.showLoading() });
  socket.emit('auction:start');
  setTimeout(() => Swal.close(), 1500);
}

function startTimer(endsAt) {
  stopTimer();
  const ring = document.getElementById('timerRing');
  const valEl = document.getElementById('timerValue');

  timerInterval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((endsAt.getTime() - Date.now()) / 1000));
    valEl.textContent = remaining;

    ring.className = 'timer-ring';
    if (remaining <= 5) ring.classList.add('danger');
    else if (remaining <= 10) ring.classList.add('warning');

    if (remaining <= 0) {
      stopTimer();
    }
  }, 200);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function adminStartTimer() {
  if (!socket || !socket.connected) return Swal.fire({ icon: 'error', title: 'Not Connected', background: '#1a1a2e', color: '#fff', timer: 2000 });
  socket.emit('admin:startTimer');
  Swal.fire({ icon: 'info', title: '⏱ Timer Started!', text: '10 seconds countdown', background: '#1a1a2e', color: '#fff', confirmButtonColor: '#00e5ff', timer: 1500, timerProgressBar: true, showConfirmButton: false });
}

function adminSellPlayer() {
  if (!socket || !socket.connected) return Swal.fire({ icon: 'error', title: 'Not Connected', background: '#1a1a2e', color: '#fff', timer: 2000 });
  const player = currentState?.activePlayer?.name || 'Player';
  const team = currentState?.lastBid?.team?.name || '?';
  const amt = currentState?.lastBid?.amountPkr;
  Swal.fire({
    title: 'Confirm SOLD?',
    html: `<b>${player}</b> → <b>${team}</b>${amt ? '<br>for <b>PKR ' + Number(amt).toLocaleString() + '</b>' : ''}`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: '✔ SOLD!',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#00e5ff',
    cancelButtonColor: '#555',
    background: '#1a1a2e',
    color: '#fff'
  }).then(r => {
    if (r.isConfirmed) {
      socket.emit('admin:sell');
      Swal.fire({ icon: 'success', title: 'SOLD!', text: `${player} → ${team}`, background: '#1a1a2e', color: '#fff', timer: 2000, timerProgressBar: true, showConfirmButton: false });
    }
  });
}

function adminSkipPlayer() {
  if (!socket || !socket.connected) return Swal.fire({ icon: 'error', title: 'Not Connected', background: '#1a1a2e', color: '#fff', timer: 2000 });
  const player = currentState?.activePlayer?.name || 'Player';
  Swal.fire({
    title: 'Skip / Unsold?',
    text: `Mark ${player} as unsold and move to next?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: '✖ Skip',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#ff9f43',
    cancelButtonColor: '#555',
    background: '#1a1a2e',
    color: '#fff'
  }).then(r => {
    if (r.isConfirmed) {
      socket.emit('admin:skip');
      Swal.fire({ icon: 'info', title: 'Skipped', text: `${player} marked unsold`, background: '#1a1a2e', color: '#fff', timer: 1500, showConfirmButton: false });
    }
  });
}

function adminResetAuction() {
  if (!socket || !socket.connected) return Swal.fire({ icon: 'error', title: 'Not Connected', background: '#1a1a2e', color: '#fff', timer: 2000 });
  Swal.fire({
    title: '⚠ RESET AUCTION?',
    html: '<span style="color:#ff4757;">All sold/unsold data will be lost!<br>Teams will be restored to original state.</span>',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: '↻ Reset Everything',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#ff4757',
    cancelButtonColor: '#555',
    background: '#1a1a2e',
    color: '#fff'
  }).then(r => {
    if (r.isConfirmed) {
      socket.emit('admin:reset');
      Swal.fire({ icon: 'success', title: 'Auction Reset!', text: 'Everything restored to original state', background: '#1a1a2e', color: '#fff', timer: 2500, timerProgressBar: true, showConfirmButton: false });
    }
  });
}

function renderBidLog() {
  const el = document.getElementById('bidLog');
  if (!bidHistory.length) {
    el.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;padding:12px 0;">No bids yet</div>';
    return;
  }
  el.innerHTML = bidHistory.map(b => `
    <div class="bid-log-item" style="display:flex;align-items:center;gap:6px;">
      ${teamLogoHtml(b.teamName, 22)}
      <span class="team-name">${b.teamName}</span>
      <span class="bid-amount" style="margin-left:auto;">${formatPkr(b.amountPkr)}</span>
    </div>
  `).join('');
}

(function () {
  if (!requireLogin()) return;
  injectNavbar('auction');
  initAuction();
})();
