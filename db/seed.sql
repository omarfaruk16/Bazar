-- ============================================================================
-- FreshCart — seed data (mirrors the reference design)
-- Run AFTER schema.sql
-- ============================================================================
begin;

-- ---- Categories (pastel tiles as in the design) --------------------------
insert into categories (id, name, slug, icon_bg, position) values
  ('11111111-0000-0000-0000-000000000001','Fruits & Vegetables','fruits-vegetables','#E9F0E1',1),
  ('11111111-0000-0000-0000-000000000002','Dairy & Eggs','dairy-eggs','#FCF3D9',2),
  ('11111111-0000-0000-0000-000000000003','Snacks','snacks','#FDEEDC',3),
  ('11111111-0000-0000-0000-000000000004','Beverages','beverages','#E3F1FB',4),
  ('11111111-0000-0000-0000-000000000005','Bakery','bakery','#F3E9D2',5),
  ('11111111-0000-0000-0000-000000000006','Meat & Seafood','meat-seafood','#FBE7E7',6),
  ('11111111-0000-0000-0000-000000000007','Household','household','#E3F3EA',7),
  ('11111111-0000-0000-0000-000000000008','Personal Care','personal-care','#FBE9EE',8),
  ('11111111-0000-0000-0000-000000000009','Medicine','medicine','#EDE7FB',9)
on conflict (id) do nothing;

-- ---- A couple of sub-categories (demonstrates nesting) -------------------
insert into categories (name, slug, parent_id, position) values
  ('Fresh Fruits','fresh-fruits','11111111-0000-0000-0000-000000000001',1),
  ('Fresh Vegetables','fresh-vegetables','11111111-0000-0000-0000-000000000001',2),
  ('Chips & Crisps','chips-crisps','11111111-0000-0000-0000-000000000003',1)
on conflict (slug) do nothing;

-- ---- Products ------------------------------------------------------------
insert into products (name, slug, category_id, price, sale_price, unit_label, stock, sales_count, is_featured, tags) values
  ('Vine-Ripened Tomatoes','vine-ripened-tomatoes','11111111-0000-0000-0000-000000000001',33.00,30.00,'1 kg',120,340,true,'{fresh,vegetable}'),
  ('Farm Potatoes','farm-potatoes','11111111-0000-0000-0000-000000000001',31.00,28.00,'1 kg',200,520,true,'{fresh,vegetable}'),
  ('Royal Gala Apples','royal-gala-apples','11111111-0000-0000-0000-000000000001',120.00,null,'1 kg',80,210,true,'{fruit,fresh}'),
  ('Farmhouse Whole Milk','farmhouse-whole-milk','11111111-0000-0000-0000-000000000002',65.00,55.00,'1 L',150,900,true,'{dairy}'),
  ('Fresh Curd','fresh-curd','11111111-0000-0000-0000-000000000002',35.00,null,'400 g',90,180,false,'{dairy}'),
  ('Farm Eggs','farm-eggs','11111111-0000-0000-0000-000000000002',80.00,72.00,'12 pcs',110,610,true,'{dairy,eggs}'),
  ('Aged Cheddar Cheese','aged-cheddar-cheese','11111111-0000-0000-0000-000000000002',110.00,null,'200 g',40,95,false,'{dairy,cheese}'),
  ('Salted Butter','salted-butter','11111111-0000-0000-0000-000000000002',58.00,null,'100 g',70,140,false,'{dairy}'),
  ('Classic Salted Potato Chips','classic-salted-potato-chips','11111111-0000-0000-0000-000000000003',33.00,30.00,'150 g',300,720,true,'{snack}'),
  ('Spicy Namkeen Mix','spicy-namkeen-mix','11111111-0000-0000-0000-000000000003',47.00,40.00,'200 g',260,480,false,'{snack}'),
  ('Butter Popcorn','butter-popcorn','11111111-0000-0000-0000-000000000003',39.00,35.00,'100 g',180,300,false,'{snack}'),
  ('Mineral Water','mineral-water','11111111-0000-0000-0000-000000000004',22.00,20.00,'1 L',500,1200,false,'{beverage}'),
  ('100% Orange Juice','orange-juice','11111111-0000-0000-0000-000000000004',90.00,null,'1 L',120,260,true,'{beverage}'),
  ('Multigrain Bread Loaf','multigrain-bread-loaf','11111111-0000-0000-0000-000000000005',40.00,null,'400 g',60,150,false,'{bakery}'),
  ('Boneless Chicken Breast','boneless-chicken-breast','11111111-0000-0000-0000-000000000006',245.00,220.00,'500 g',45,320,true,'{meat}'),
  ('Lemon Dish Soap','lemon-dish-soap','11111111-0000-0000-0000-000000000007',65.00,null,'500 ml',140,210,false,'{household,cleaning}'),
  ('Laundry Detergent Powder','laundry-detergent-powder','11111111-0000-0000-0000-000000000007',180.00,null,'1 kg',95,175,false,'{household,cleaning}'),
  ('Floor Cleaner','floor-cleaner','11111111-0000-0000-0000-000000000007',95.00,null,'1 L',110,130,false,'{household,cleaning}'),
  ('Anti-Dandruff Shampoo','anti-dandruff-shampoo','11111111-0000-0000-0000-000000000008',145.00,null,'340 ml',85,160,false,'{personal-care}'),
  ('Paracetamol Tablets','paracetamol-tablets','11111111-0000-0000-0000-000000000009',15.00,null,'10 tabs',400,850,true,'{medicine}'),
  ('Vitamin C Effervescent','vitamin-c-effervescent','11111111-0000-0000-0000-000000000009',95.00,null,'20 tabs',150,240,false,'{medicine}'),
  ('Antiseptic Cream','antiseptic-cream','11111111-0000-0000-0000-000000000009',45.00,null,'30 g',180,190,false,'{medicine}'),
  ('Cough Syrup','cough-syrup','11111111-0000-0000-0000-000000000009',85.00,null,'100 ml',120,210,false,'{medicine}'),
  ('Digital Thermometer','digital-thermometer','11111111-0000-0000-0000-000000000009',180.00,null,'1 pc',60,90,false,'{medicine}')
on conflict (slug) do nothing;

-- ---- Hero banners --------------------------------------------------------
insert into banners (title, subtitle, caption, bg_color, position) values
  ('Enjoy The Special','Offer Up To 30%','From 21st July, 2026','#2F9E5B',1),
  ('Fresh & Fast','Free delivery over ৳500','Every day, all week','#FF7A45',2),
  ('Weekend Bonanza','Flat 15% on Dairy','Sat & Sun only','#1E2A22',3)
on conflict do nothing;

-- ---- Home sections (dynamic, condition-driven) ---------------------------
insert into sections (scope, title, source_type, conditions, sort_by, limit_count, position) values
  ('home','Offered','dynamic','{"on_sale":true}','discount',10,1),
  ('home','Daily Needs','dynamic','{"category_ids":["11111111-0000-0000-0000-000000000002","11111111-0000-0000-0000-000000000007"]}','best_selling',10,2),
  ('home','Medicine','dynamic','{"category_ids":["11111111-0000-0000-0000-000000000009"]}','newest',10,3),
  ('home','All Products','dynamic','{}','newest',12,4)
on conflict do nothing;

-- ---- Coupons -------------------------------------------------------------
insert into coupons (code, title, discount_type, discount_value, applies_to, min_order_amount, max_discount) values
  ('WELCOME10','10% off your first order','percent',10,'all',200,100),
  ('DAIRY15','15% off Dairy & Eggs','percent',15,'category',0,null),
  ('FREESHIP','Free delivery','free_shipping',0,'all',300,null)
on conflict (code) do nothing;

update coupons set category_ids = array['11111111-0000-0000-0000-000000000002'::uuid]
  where code = 'DAIRY15';

commit;
