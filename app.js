// --- DOM Elements ---
const guestbookForm = document.getElementById('guestbook-form');
const nameInput = document.getElementById('name-input');
const messageInput = document.getElementById('message-input');
const guestbookList = document.getElementById('guestbook-list');
const entryCountBadge = document.getElementById('entry-count');
const emptyState = document.getElementById('empty-state');
const confirmModal = document.getElementById('confirm-modal');
const confirmYes = document.getElementById('confirm-yes');
const confirmNo = document.getElementById('confirm-no');

// --- State Management ---
let guestbookEntries = [];

// --- Functions ---

// 로컬스토리지에서 데이터를 로드합니다.
function loadEntries() {
    const storedData = localStorage.getItem('guestbook_entries');
    if (storedData) {
        try {
            guestbookEntries = JSON.parse(storedData);
        } catch (e) {
            console.error('로컬스토리지 데이터 파싱 실패:', e);
            guestbookEntries = [];
        }
    }
}

// 로컬스토리지에 데이터를 저장합니다.
function saveEntries() {
    localStorage.setItem('guestbook_entries', JSON.stringify(guestbookEntries));
}

// 시간 문자열 포맷팅 (YYYY. MM. DD. HH:MM)
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}. ${month}. ${day}. ${hours}:${minutes}`;
}

// 화면을 새로 고쳐 방명록 리스트를 렌더링합니다.
function renderList() {
    // 뱃지 카운트 갱신
    entryCountBadge.textContent = guestbookEntries.length;

    // 만약 리스트가 비어 있다면 empty state 노출
    if (guestbookEntries.length === 0) {
        guestbookList.innerHTML = '';
        guestbookList.appendChild(emptyState);
        emptyState.style.display = 'flex';
        return;
    }

    // empty state 숨기기
    emptyState.style.display = 'none';

    // 최신 항목이 위로 가도록 역순 정렬된 돔 렌더링
    const sortedEntries = [...guestbookEntries].sort((a, b) => b.timestamp - a.timestamp);
    
    guestbookList.innerHTML = '';
    
    sortedEntries.forEach(entry => {
        const card = document.createElement('article');
        card.className = 'guest-card';
        card.setAttribute('data-id', entry.id);

        card.innerHTML = `
            <div class="card-header">
                <div class="user-info">
                    <span class="user-name">${escapeHTML(entry.name)}</span>
                    <span class="post-time">${formatTime(entry.timestamp)}</span>
                </div>
                <button type="button" class="delete-btn" aria-label="방명록 삭제">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
            <p class="card-message">${escapeHTML(entry.message)}</p>
        `;

        guestbookList.appendChild(card);
    });
}

// XSS 공격 방지를 위한 HTML 이스케이프 처리
function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// 방명록 등록
function addEntry(name, message) {
    const newEntry = {
        id: 'entry_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        message: message.trim(),
        timestamp: Date.now()
    };

    guestbookEntries.push(newEntry);
    saveEntries();
    renderList();
}

// 커스텀 모달 노출 및 결과 반환 (Promise)
function showConfirmModal() {
    return new Promise((resolve) => {
        confirmModal.classList.add('active');
        confirmModal.setAttribute('aria-hidden', 'false');

        const handleConfirm = () => {
            cleanup();
            resolve(true);
        };
        const handleCancel = () => {
            cleanup();
            resolve(false);
        };
        const cleanup = () => {
            confirmYes.removeEventListener('click', handleConfirm);
            confirmNo.removeEventListener('click', handleCancel);
            confirmModal.classList.remove('active');
            confirmModal.setAttribute('aria-hidden', 'true');
        };

        confirmYes.addEventListener('click', handleConfirm);
        confirmNo.addEventListener('click', handleCancel);
    });
}

// 방명록 삭제
async function deleteEntry(id) {
    const confirmed = await showConfirmModal();
    if (confirmed) {
        guestbookEntries = guestbookEntries.filter(entry => entry.id !== id);
        saveEntries();
        renderList();
    }
}

// 에러 표시 리셋
function clearErrors() {
    nameInput.classList.remove('error');
    messageInput.classList.remove('error');
}

// --- Event Listeners ---

guestbookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();

    const name = nameInput.value;
    const message = messageInput.value;
    let hasError = false;

    if (!name.trim()) {
        nameInput.classList.add('error');
        hasError = true;
    }
    if (!message.trim()) {
        messageInput.classList.add('error');
        hasError = true;
    }

    if (hasError) return;

    addEntry(name, message);
    
    // 폼 초기화 및 첫 번째 입력칸 포커스
    guestbookForm.reset();
    nameInput.focus();
});

// 실시간 에러 테두리 지우기
nameInput.addEventListener('input', () => nameInput.classList.remove('error'));
messageInput.addEventListener('input', () => messageInput.classList.remove('error'));

// 이벤트 위임 방식을 사용한 방명록 삭제 이벤트 감지
guestbookList.addEventListener('click', (e) => {
    const deleteBtn = e.target.closest('.delete-btn');
    if (deleteBtn) {
        const card = deleteBtn.closest('.guest-card');
        const id = card.getAttribute('data-id');
        deleteEntry(id);
    }
});

// --- App Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    loadEntries();
    renderList();
});
