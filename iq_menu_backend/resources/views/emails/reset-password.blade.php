<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8">
    <title>إعادة تعيين كلمة المرور</title>
</head>
<body style="margin:0;background:#f6f4ef;font-family:Tahoma,Arial,sans-serif;color:#1d1d1b;">
    <div style="max-width:520px;margin:32px auto;background:#ffffff;border:1px solid #e9e4d8;border-radius:16px;padding:32px;text-align:right;">
        <h1 style="margin:0 0 16px;font-size:22px;">إعادة تعيين كلمة المرور</h1>
        <p style="font-size:15px;line-height:1.8;margin:0 0 8px;">مرحباً {{ $user->name }}،</p>
        <p style="font-size:15px;line-height:1.8;margin:0 0 24px;">
            وصلنا طلب لإعادة تعيين كلمة المرور لحسابك (اسم المستخدم: <bdi dir="ltr">{{ $user->user_name }}</bdi>).
            اضغط على الزر لاختيار كلمة مرور جديدة.
        </p>
        <p style="text-align:center;margin:0 0 24px;">
            <a href="{{ $resetUrl }}" style="display:inline-block;background:#b42318;color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:10px;">
                اختيار كلمة مرور جديدة
            </a>
        </p>
        <p style="font-size:13px;line-height:1.8;color:#6b6b66;margin:0;">
            ينتهي هذا الرابط خلال {{ $expiresInMinutes }} دقيقة. إذا لم تطلب إعادة التعيين فتجاهل هذه الرسالة، ولن يتغير شيء في حسابك.
        </p>
    </div>
</body>
</html>
