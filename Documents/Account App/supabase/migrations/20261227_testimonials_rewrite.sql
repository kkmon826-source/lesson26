-- Replace landing-page testimonials with original wording for 小店賬房.

update public.testimonials
set
  author_name = seed.author_name,
  author_org = seed.author_org,
  content = seed.content
from (
  values
    (1, '梁家輝', '海風貿易行', '「以前月尾對住一堆單據好頭痛，而家影完相就入到帳，夜晚可以早啲收工。」'),
    (2, '周雅文', '晴天設計社', '「我本身唔識做會計，但問一句就知今個月賺幾多，用得好安心。」'),
    (3, '吳俊傑', '巷口便利店', '「銀行月結單同帳目可以對住睇，唔使再自己逐條核對。」'),
    (4, '鄭美玲', '暖心茶餐廳', '「未收錢同報稅日子會提我，唔使再靠記事簿記住。」'),
    (5, '蔡國棟', '迅達物流', '「兩間公司嘅數分開睇，切換好快，唔會撈亂。」'),
    (6, '馮詩涵', '小日子花店', '「報價同發票幾分鐘就出到，客人收到都覺得我哋好正規。」')
) as seed(sort_order, author_name, author_org, content)
where public.testimonials.sort_order = seed.sort_order
  and public.testimonials.owner_email = 'acct.b.20261226155602@example.com';
