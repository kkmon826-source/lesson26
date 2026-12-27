-- Rename the public brand from 小店賬房 to ShopBooks.

update public.site_pages
set sections = replace(replace(sections::text, '小店賬房', 'ShopBooks'), 'ShopBooks提供', 'ShopBooks 提供')::jsonb
where sections::text like '%小店賬房%'
   or sections::text like '%ShopBooks提供%';
