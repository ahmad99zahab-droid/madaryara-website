# صور الدوران ٣٦٠° — 360° photo sets

هنا توضع سلاسل الصور التي تجعل الجهاز يدور تحت الماوس.
This folder holds the photo series that let a device turn under the mouse.

لا يظهر شيء على الموقع قبل أن يصل مجلّد كامل إلى هنا. الأجهزة التي بلا مجلّد
تبقى كما هي تماماً: صورة واحدة ثابتة.
Nothing appears on the site until a complete folder lands here. Devices without
a folder stay exactly as they are: one still photo.

---

## ١. اسم المجلّد — Folder name

اسم المجلّد = اسم الجهاز كما هو مكتوب على الموقع، بأحرف صغيرة، وكل حرف غير
`a–z` أو `0–9` يصير شرطة `-`.

The folder name is the device name as it appears on the site, lower-cased, with
every character that is not `a–z` or `0–9` turned into a hyphen.

| الجهاز — Device | المجلّد — Folder |
|---|---|
| Thermomac FDO Drying Oven | `images/spin/thermomac-fdo-drying-oven/` |
| Optika B-292 | `images/spin/optika-b-292/` |
| Atago PAL-3 | `images/spin/atago-pal-3/` |

إذا لم يتطابق الاسم، أضف `data-spin="اسم-المجلّد"` على بطاقة الجهاز في ملف
الماركة. لكن المطابقة أسهل.
If a name will not match, add `data-spin="folder-name"` to the device card in
its brand page. Matching the name is easier.

## ٢. عدد الصور — How many frames

| العدد | الزاوية بين صورة وأخرى | النتيجة |
|---|---|---|
| ٣٦ | ١٠° | دوران ناعم — the smooth one, recommended |
| ٢٤ | ١٥° | جيد جداً — very good |
| ١٢ | ٣٠° | مقبول، تُحسّ القفزات — acceptable, slightly steppy |
| ٦ | ٦٠° | الحدّ الأدنى الذي يقبله الموقع — the minimum the site accepts |

أقل من ٦ صور: يتجاهل الموقع المجلّد ويبقى على الصورة الثابتة.
Fewer than 6 frames: the site ignores the folder and keeps the still photo.

## ٣. التصوير — Shooting

- **الكاميرا ثابتة.** ثبّتها على حامل ولا تلمسها بين اللقطات. الجهاز هو الذي
  يدور، لا الكاميرا.
  **The camera does not move.** Put it on a tripod and do not touch it between
  shots. The device turns, not the camera.
- **قرص دوّار** أو ورقة عليها دائرة مقسّمة ٣٦ خطاً (كل ١٠°). ضع الجهاز في
  المركز ولُفّه خطاً واحداً قبل كل لقطة.
  A **turntable**, or a sheet of paper with a circle marked in 36 steps (10°
  each). Centre the device and turn it one mark before each shot.
- **اتجاه الدوران:** عكس عقارب الساعة بالنظر من فوق — أي أن جانب الجهاز الأيمن
  يتقدّم نحو الكاميرا. إذا خرج الدوران بالمقلوب، أضف ملف `options.json` في
  المجلّد نفسه يحوي `{ "reverse": true }` بدل إعادة التصوير.
  **Direction:** counter-clockwise seen from above — the device's right side
  comes toward the camera. If the turn ends up backwards, drop an
  `options.json` holding `{ "reverse": true }` into the folder instead of
  reshooting.
- **إضاءة ثابتة** في كل اللقطات. لا شمس متحرّكة ولا ظل يتبدّل: الظل المتحرّك
  يُفسد إحساس الدوران أكثر من قلّة الصور.
  **Constant light** across every frame. No moving sun, no shifting shadow: a
  shadow that jumps ruins the turn more than a low frame count does.
- **خلفية بيضاء** أو رمادية فاتحة بلا خطوط، مثل باقي صور الموقع.
  **A white** or light-grey seamless background, like the site's other photos.
- **الحجم لا يتغيّر.** نفس المسافة ونفس العدسة في كل اللقطات، والجهاز يملأ
  الإطار نفسه، مع هامش ١٠٪ حوله حتى لا يُقصّ عند الدوران.
  **The size does not change.** Same distance and lens throughout, the device
  filling the same frame, with a 10% margin so nothing clips as it turns.
- **صورة مربّعة** ١٢٠٠×١٢٠٠ بكسل (٨٠٠×٨٠٠ كحد أدنى).
  **Square frames**, 1200×1200 px (800×800 minimum).

### بالهاتف — With a phone

يكفي هاتف: ثبّته على حامل، شغّل القفل اليدوي للتعريض والتركيز (في iPhone:
اضغط مطوّلاً على الشاشة حتى يظهر AE/AF LOCK) حتى لا يتبدّل السطوع بين
اللقطات، ثم لُفّ الجهاز خطاً خطاً.

A phone is enough: tripod, lock exposure and focus (on iPhone: press and hold
until AE/AF LOCK appears) so the brightness cannot drift between frames, then
turn the device one mark at a time.

## ٤. الملفات — Files

- التسمية بالترتيب: `01.webp`, `02.webp`, `03.webp` … بترتيب الدوران.
  Name them in turning order: `01.webp`, `02.webp`, `03.webp`, …
- الصيغة: `webp` (الأفضل)، أو `avif`, `jpg`, `png`.
  Format: `webp` (best), or `avif`, `jpg`, `png`.
- حجم كل صورة تحت ١٢٠ كيلوبايت، ومجموع المجلّد تحت ٤ ميغابايت. الزائر لا يحمّل
  السلسلة إلا عند وقوفه على الجهاز، لكن حجمها يبقى مهماً على الهاتف.
  Keep each file under 120 KB and the whole folder under 4 MB. A visitor only
  downloads the series when they stop on that device, but the size still
  matters on a phone.

## ٥. بعد النسخ — After copying

```
npm run build
```

يقرأ البناء المجلّدات ويكتب `data/spin.json` بنفسه. بعدها يظهر على بطاقة
الجهاز شارة `360°`، ويكفي المرور بالماوس فوق الصورة ليدور، وفي نافذة
"التفاصيل" يمكن سحبه بالماوس أو تدويره بأسهم لوحة المفاتيح.

The build reads the folders and writes `data/spin.json` itself. After that the
device's card carries a `360°` chip, moving the mouse across the photo turns
it, and in the Details window it can be dragged with the mouse or turned with
the arrow keys.

## ٦. بم نبدأ — Where to start

ابدأ بثلاثة إلى عشرة أجهزة رئيسية، لا بـ٥٩٣ جهازاً. الأجهزة التي يسأل عنها
الزبائن أكثر، والتي لها جوانب تستحق الرؤية: الأفران، أجهزة القياس المحمولة،
المجاهر.

Start with three to ten flagship devices, not 593. The ones customers ask
about most, and the ones whose sides are worth seeing: the ovens, the handheld
meters, the microscopes.
