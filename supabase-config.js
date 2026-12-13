// Public browser configuration only. Never put a Supabase secret/service-role key here.
const SUPABASE_URL = 'https://rumjsozzlapdyzcrxgri.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6Mos-e7w6fBb8TB921QPrw_pGxKs-oj';
const BOOKS_BUCKET = 'Books';

window.LIBRARY_CONFIG = {
  url: SUPABASE_URL,
  publishableKey: SUPABASE_PUBLISHABLE_KEY,
  bucket: BOOKS_BUCKET
};

const ADMIN_EMAILS = [
  'johanlieberto984@gmail.com',
  'basilkhalil2072008@gmail.com'
];

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

// التحقق هل المستخدم الحالي مسجل دخول كأدمن
async function isCurrentUserAdmin(supabaseClient = supabase) {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user || !user.email) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
}

// دالة حذف كتاب (تعمل للكتب العربية والإنجليزية بنفس الطريقة)
async function deleteBook(supabaseClient, bookId, storageFilePath = null) {
  const allowed = await isCurrentUserAdmin(supabaseClient);
  if (!allowed) {
    alert('غير مسموح لك بحذف الكتب.');
    return;
  }

  // 1. حذف سجل الكتاب من الجدول
  const { error: dbError } = await supabaseClient
    .from('books')
    .delete()
    .eq('id', bookId);

  if (dbError) {
    console.error('خطأ أثناء حذف الكتاب:', dbError.message);
    alert('تعذر حذف الكتاب.');
    return;
  }

  // 2. حذف الملف من Storage إذا كان محفوظاً هناك
  if (storageFilePath) {
    const { error: storageError } = await supabaseClient.storage
      .from(BOOKS_BUCKET)
      .remove([storageFilePath]);

    if (storageError) {
      console.error('تم حذف السجل لكن حدث خطأ في حذف الملف:', storageError.message);
    }
  }

  alert('تم حذف الكتاب بنجاح.');
  // أعد استدعاء دالة عرض الكتب لتحديث الصفحة
}
