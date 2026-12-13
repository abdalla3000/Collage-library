   const SUPABASE_URL = 'https://rumjsozzlapdyzcrxgri.supabase.co';
    const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6Mos-e7w6fBb8TB921QPrw_pGxKs-oj';
    const BOOKS_BUCKET = 'Books';

    const ADMIN_EMAILS = [
      'johanlieberto984@gmail.com',
      'basilkhalil2072008@gmail.com'
    ];

    window.LIBRARY_CONFIG = {
      url: SUPABASE_URL,
      publishableKey: SUPABASE_PUBLISHABLE_KEY,
      bucket: BOOKS_BUCKET
    };

    const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

    let allBooks = [];
    let currentUser = null;

    const booksGrid = document.getElementById('booksGrid');
    const searchInput = document.getElementById('searchInput');
    const yearFilter = document.getElementById('yearFilter');
    const totalBooksCount = document.getElementById('totalBooksCount');
    const adminPanel = document.getElementById('adminPanel');
    const authControls = document.getElementById('authControls');
    const loginModal = document.getElementById('loginModal');

    function isAdminUser(user) {
      if (!user || !user.email) return false;
      return ADMIN_EMAILS.includes(user.email.toLowerCase());
    }

    function formatBytes(bytes) {
      if (!bytes || Number.isNaN(Number(bytes))) return '';
      const mb = Number(bytes) / (1024 * 1024);
      return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(Number(bytes) / 1024)} KB`;
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function getBookPdfUrl(book) {
      const bucketName = book.storage_bucket || BOOKS_BUCKET;
      const objectPath = book.storage_object_path;
      if (!objectPath) return null;
      const { data } = supabaseClient.storage.from(bucketName).getPublicUrl(objectPath);
      return data?.publicUrl || null;
    }

    function renderAuthUI() {
      const admin = isAdminUser(currentUser);
      adminPanel.classList.toggle('active', admin);

      if (currentUser) {
        authControls.innerHTML = `
          <span style="font-size:0.85rem; color:var(--muted);">${escapeHtml(currentUser.email)}</span>
          <button class="btn btn-soft" id="headerLogoutBtn" type="button">خروج</button>
        `;
        document.getElementById('headerLogoutBtn').addEventListener('click', handleLogout);
      } else {
        authControls.innerHTML = `<button class="btn" id="openLoginBtn" type="button">دخول المشرف</button>`;
        document.getElementById('openLoginBtn').addEventListener('click', () => {
          document.getElementById('loginStatus').textContent = '';
          loginModal.classList.add('active');
        });
      }
      renderBooks();
    }

    function populateYearFilter(books) {
      const currentValue = yearFilter.value;
      const years = [...new Set(books.map(b => b.academic_year).filter(Boolean))];
      yearFilter.innerHTML = `<option value="ALL">كل الفرق الدراسية</option>`;
      years.forEach((yr) => {
        const opt = document.createElement('option');
        opt.value = yr;
        opt.textContent = yr;
        yearFilter.appendChild(opt);
      });
      if (years.includes(currentValue)) {
        yearFilter.value = currentValue;
      }
    }

    function renderBooks() {
      const query = searchInput.value.trim().toLowerCase();
      const selectedYear = yearFilter.value;
      const admin = isAdminUser(currentUser);

      const filtered = allBooks.filter((book) => {
        const matchesYear = selectedYear === 'ALL' || book.academic_year === selectedYear;
        const haystack = [
          book.title,
          book.subtitle,
          book.description,
          book.course_code,
          book.academic_year,
          book.semester
        ].filter(Boolean).join(' ').toLowerCase();

        const matchesQuery = !query || haystack.includes(query);
        return matchesYear && matchesQuery;
      });

      totalBooksCount.textContent = allBooks.length;

      if (!filtered.length) {
        booksGrid.innerHTML = `<div class="empty-state">لا توجد كتب مطابقة للبحث الحالي.</div>`;
        return;
      }

      booksGrid.innerHTML = filtered.map((book) => {
        const pdfUrl = getBookPdfUrl(book);
        const sizeText = formatBytes(book.file_size_bytes);
        const langText = book.language === 'en' ? 'إنجليزي' : 'عربي';

        return `
          <article class="book-card">
            <div>
              <div class="book-top">
                <span class="tag">${escapeHtml(book.course_code || 'مقرر دراسي')}</span>
                <span class="year-tag">${escapeHtml(book.academic_year || 'عام')}</span>
              </div>
              <h3 class="book-title">${escapeHtml(book.title)}</h3>
              <p class="book-desc">${escapeHtml(book.description || 'كتاب دراسي متاح للطلاب مجاناً.')}</p>
            </div>

            <div>
              <div class="book-meta">
                <span>اللغة: ${langText}</span>
                <span>${book.semester ? escapeHtml(book.semester) : ''}</span>
                <span>${sizeText}</span>
              </div>

              <div class="book-actions" style="margin-top:12px;">
                ${
                  pdfUrl
                    ? `
                      <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">فتح PDF</a>
                      <a href="${escapeHtml(pdfUrl)}" download class="btn btn-soft">تحميل</a>
                    `
                    : `<button class="btn" type="button" disabled>الملف غير متاح</button>`
                }
                ${
                  admin
                    ? `<button class="btn btn-danger" type="button" onclick="handleDeleteBook('${escapeHtml(book.id)}', '${escapeHtml(book.storage_object_path || '')}')">حذف</button>`
                    : ''
                }
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    async function loadBooks() {
      booksGrid.innerHTML = `<div class="empty-state">جاري تحميل الكتب...</div>`;

      const { data, error } = await supabaseClient
        .from('college_library_view')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading books:', error);
        booksGrid.innerHTML = `<div class="empty-state">تعذر تحميل الكتب حالياً. تأكد من إعدادات قاعدة البيانات والـ RLS.</div>`;
        return;
      }

      allBooks = data || [];
      populateYearFilter(allBooks);
      renderBooks();
    }

    window.handleDeleteBook = async function(bookId, storageObjectPath) {
      if (!isAdminUser(currentUser)) {
        alert('غير مسموح لك بحذف الكتب.');
        return;
      }

      const confirmed = confirm('هل أنت متأكد من حذف هذا الكتاب نهائياً؟');
      if (!confirmed) return;

      const { error: dbError } = await supabaseClient
        .from('books')
        .delete()
        .eq('id', bookId);

      if (dbError) {
        console.error('Delete book error:', dbError);
        alert('حدث خطأ أثناء حذف الكتاب من قاعدة البيانات.');
        return;
      }

      if (storageObjectPath) {
        const { error: storageError } = await supabaseClient.storage
          .from(BOOKS_BUCKET)
          .remove([storageObjectPath]);

        if (storageError) {
          console.warn('Storage remove warning:', storageError);
        }
      }

      await loadBooks();
    };

    document.getElementById('uploadBookForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const statusEl = document.getElementById('uploadStatus');
      const submitBtn = document.getElementById('submitBookBtn');

      if (!isAdminUser(currentUser)) {
        statusEl.className = 'status-msg status-err';
        statusEl.textContent = 'يجب تسجيل الدخول بحساب مشرف أولاً.';
        return;
      }

      const title = document.getElementById('bookTitle').value.trim();
      const courseCode = document.getElementById('courseCode').value.trim() || null;
      const academicYear = document.getElementById('academicYear').value.trim() || null;
      const semester = document.getElementById('semester').value.trim() || null;
      const language = document.getElementById('bookLanguage').value;
      const description = document.getElementById('bookDesc').value.trim() || null;
      const fileInput = document.getElementById('pdfFile');
      const file = fileInput.files[0];

      if (!title || !file) {
        statusEl.className = 'status-msg status-err';
        statusEl.textContent = 'يرجى إدخال عنوان الكتاب واختيار ملف PDF.';
        return;
      }

      submitBtn.disabled = true;
      statusEl.className = 'status-msg';
      statusEl.textContent = 'جاري رفع ملف PDF إلى التخزين...';

      const safeFileName = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;

      const { error: uploadError } = await supabaseClient.storage
        .from(BOOKS_BUCKET)
        .upload(safeFileName, file, {
          contentType: 'application/pdf',
          upsert: false
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        statusEl.className = 'status-msg status-err';
        statusEl.textContent = `فشل رفع الملف: ${uploadError.message}`;
        submitBtn.disabled = false;
        return;
      }

      statusEl.textContent = 'جاري حفظ بيانات الكتاب في قاعدة البيانات...';

      const { data: insertedBook, error: bookError } = await supabaseClient
        .from('books')
        .insert({
          title,
          course_code: courseCode,
          academic_year: academicYear,
          semester,
          language,
          description
        })
        .select('id')
        .single();

      if (bookError) {
        console.error('Book insert error:', bookError);
        statusEl.className = 'status-msg status-err';
        statusEl.textContent = `تم رفع الملف لكن تعذر حفظ بيانات الكتاب: ${bookError.message}`;
        submitBtn.disabled = false;
        return;
      }

      const { error: fileRowError } = await supabaseClient
        .from('book_files')
        .insert({
          book_id: insertedBook.id,
          storage_bucket: BOOKS_BUCKET,
          storage_object_path: safeFileName,
          mime_type: 'application/pdf',
          file_size_bytes: file.size
        });

      if (fileRowError) {
        console.error('book_files insert error:', fileRowError);
        statusEl.className = 'status-msg status-err';
        statusEl.textContent = `تم حفظ الكتاب لكن تعذر ربط الملف: ${fileRowError.message}`;
        submitBtn.disabled = false;
        return;
      }

      statusEl.className = 'status-msg status-ok';
      statusEl.textContent = 'تم رفع الكتاب ونشره بنجاح!';
      e.target.reset();
      submitBtn.disabled = false;
      await loadBooks();
    });

    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const loginStatus = document.getElementById('loginStatus');
      const email = document.getElementById('adminEmail').value.trim();
      const password = document.getElementById('adminPassword').value;

      loginStatus.className = 'status-msg';
      loginStatus.textContent = 'جاري تسجيل الدخول...';

      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

      if (error) {
        loginStatus.className = 'status-msg status-err';
        loginStatus.textContent = 'بيانات الدخول غير صحيحة.';
        return;
      }

      currentUser = data.user;
      renderAuthUI();
      loginModal.classList.remove('active');
    });

    async function handleLogout() {
      await supabaseClient.auth.signOut();
      currentUser = null;
      renderAuthUI();
    }

    document.getElementById('closeLoginBtn').addEventListener('click', () => {
      loginModal.classList.remove('active');
    });

    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    searchInput.addEventListener('input', renderBooks);
    yearFilter.addEventListener('change', renderBooks);

    async function init() {
      const { data: { session } } = await supabaseClient.auth.getSession();
      currentUser = session?.user || null;
      renderAuthUI();
      await loadBooks();

      supabaseClient.auth.onAuthStateChange((_event, nextSession) => {
        currentUser = nextSession?.user || null;
        renderAuthUI();
      });
    }

    init();