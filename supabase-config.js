// Public browser configuration only. Never put a Supabase secret/service-role key here.
window.LIBRARY_CONFIG = {
  url: 'https://yyskcbxzcneetgcugyzx.supabase.co',
  publishableKey: 'sb_publishable_b7uwr7YMEJmYz3HjovdhXQ_PajYrPF_'
};
const ADMIN_EMAILS = [
  'johanlieberto984@gmail.com',
  'basilkhalil2072008@gmail.com'
];

// التحقق هل المستخدم الحالي مسجل دخول كأدمن
async function isCurrentUserAdmin(supabaseClient) {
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
    .from('books') // غيّر اسم الجدول إذا كان مختلفاً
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
      .from('books-bucket') // غيّر اسم الـ bucket إذا كان مختلفاً
      .remove([storageFilePath]);

    if (storageError) {
      console.error('تم حذف السجل لكن حدث خطأ في حذف الملف:', storageError.message);
    }
  }

  alert('تم حذف الكتاب بنجاح.');
  // أعد استدعاء دالة عرض الكتب لتحديث الصفحة
}
const supabaseUrl = 'https://rumjsozzlapdyzcrxgri.supabase.co';
const supabaseKey = 'sb_publishable_6Mos-e7w6fBb8TB921QPrw_pGxKs-oj';
const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
