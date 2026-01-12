import re

# قراءة الملف
with open('js/script.js', 'r', encoding='utf-8') as f:
    content = f.read()
    lines = content.split('\n')

errors = []

# فحص 1: عد الأقواس
open_braces = content.count('{')
close_braces = content.count('}')
open_parens = content.count('(')
close_parens = content.count(')')
open_brackets = content.count('[')
close_brackets = content.count(']')

print(f"=== فحص الأقواس ===")
print(f"{{ : {open_braces}")
print(f"}} : {close_braces}")
if open_braces != close_braces:
    errors.append(f"❌ الأقواس المعقوفة غير متطابقة: {open_braces} != {close_braces}")
    print(f"❌ فرق: {open_braces - close_braces}")
else:
    print(f"✅ متطابقة")

print(f"\n( : {open_parens}")
print(f") : {close_parens}")
if open_parens != close_parens:
    errors.append(f"❌ الأقواس العادية غير متطابقة: {open_parens} != {close_parens}")
    print(f"❌ فرق: {open_parens - close_parens}")
else:
    print(f"✅ متطابقة")

print(f"\n[ : {open_brackets}")
print(f"] : {close_brackets}")
if open_brackets != close_brackets:
    errors.append(f"❌ الأقواس المربعة غير متطابقة: {open_brackets} != {close_brackets}")
    print(f"❌ فرق: {open_brackets - close_brackets}")
else:
    print(f"✅ متطابقة")

# فحص 2: البحث عن Optional Chaining
print(f"\n=== فحص Optional Chaining ===")
optional_chaining_pattern = r'\?\.\w'
matches = list(re.finditer(optional_chaining_pattern, content))
if matches:
    errors.append(f"❌ وُجد {len(matches)} استخدام لـ Optional Chaining (?.)")
    print(f"❌ وُجد {len(matches)} استخدام")
    for i, match in enumerate(matches[:5], 1):
        line_num = content[:match.start()].count('\n') + 1
        context = lines[line_num-1]
        print(f"  {i}. السطر {line_num}: {context.strip()[:60]}")
else:
    print("✅ لا يوجد Optional Chaining")

# فحص 3: البحث عن أخطاء Syntax شائعة
print(f"\n=== فحص أخطاء Syntax ===")

# فحص عدم إغلاق السلاسل النصية
unclosed_strings = re.findall(r'^\s*["\'](?:[^"\'\\]|\\.)*$', content, re.MULTILINE)
if unclosed_strings:
    errors.append(f"❌ قد توجد سلاسل نصية غير مغلقة")
    print(f"❌ قد توجد {len(unclosed_strings)} سلسلة غير مغلقة")
else:
    print("✅ جميع السلاسل النصية مغلقة")

# فحص Template Literals غير المغلقة
unclosed_template = content.count('`') % 2
if unclosed_template != 0:
    errors.append("❌ قد يوجد template literal غير مغلق")
    print(f"❌ عدد ` : {content.count('`')} (يجب أن يكون زوجياً)")
else:
    print(f"✅ جميع template literals مغلقة (عدد ` : {content.count('`')})")

# فحص 4: الأسطر الأخيرة
print(f"\n=== الأسطر الأخيرة (آخر 10 أسطر) ===")
for i in range(max(0, len(lines) - 10), len(lines)):
    if lines[i].strip():
        print(f"{i+1}: {lines[i]}")

# فحص 5: البحث عن كلمات محجوزة مكتوبة بشكل خاطئ
print(f"\n=== فحص الكلمات المحجوزة ===")
wrong_keywords = [
    (r'\bconstant\b', 'const'),
    (r'\bfuntion\b', 'function'),
    (r'\bretrun\b', 'return'),
    (r'\blesItem\b', 'setItem'),
]

for pattern, correct in wrong_keywords:
    matches = list(re.finditer(pattern, content, re.IGNORECASE))
    if matches:
        errors.append(f"❌ كلمة خاطئة: {pattern} (يجب أن تكون {correct})")
        for match in matches[:3]:
            line_num = content[:match.start()].count('\n') + 1
            print(f"❌ السطر {line_num}: {lines[line_num-1].strip()[:60]}")

# النتيجة النهائية
print(f"\n{'='*50}")
if errors:
    print(f"❌ وُجدت {len(errors)} مشكلة:")
    for error in errors:
        print(f"  • {error}")
else:
    print("✅ لم يتم العثور على أخطاء واضحة في الملف!")
print(f"{'='*50}")