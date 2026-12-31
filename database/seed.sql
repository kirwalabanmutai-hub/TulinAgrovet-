USE tulin_agrovet;

INSERT INTO categories (name, slug, description, sort_order) VALUES
('Certified Seeds','seeds','Maize, vegetable and pasture seeds',1),
('Fertilizers & Soil Enhancers','fertilizers','Planting, top-dressing and foliar fertilizers',2),
('Crop Protection','pesticides','Herbicides, fungicides and insecticides',3),
('Veterinary Medicines','vet','Vaccines, antibiotics and livestock health products',4),
('Animal Feeds & Supplements','feed','Dairy, poultry and mineral supplements',5),
('Farm Equipment & Tools','equipment','Sprayers, irrigation and dairy equipment',6)
ON DUPLICATE KEY UPDATE description=VALUES(description);

INSERT INTO delivery_options (name, code, description, base_fee, free_threshold) VALUES
('Cherangani store pickup','pickup','Collect from the Cherangani store along C48',0,0),
('Local boda-boda/van delivery','local','Delivery within Trans Nzoia',300,5000),
('Courier parcel','courier','Eldoret, Nakuru and nationwide courier delivery',650,5000)
ON DUPLICATE KEY UPDATE description=VALUES(description);

INSERT INTO coupons (code, discount_type, discount_value, minimum_order, usage_limit, is_active) VALUES
('TULIN10','percentage',10,2000,1000,1)
ON DUPLICATE KEY UPDATE discount_value=VALUES(discount_value);

INSERT INTO products (category_id,sku,name,slug,short_description,description,active_ingredient,usage_instructions,package_size,price,compare_at_price,stock_quantity,low_stock_threshold,image_url,is_featured) VALUES
((SELECT id FROM categories WHERE slug='seeds'),'TA-SEED-DH04-2KG','DH04 Hybrid Maize Seeds 2kg','dh04-hybrid-maize-seeds-2kg','Certified hybrid maize seed','Certified hybrid maize seed for high-altitude North Rift farms.','Hybrid maize seed','Plant at 75 cm x 25 cm at onset of rains.','2 kg',680,750,45,5,'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='fertilizers'),'TA-FERT-DAP-50','DAP Fertilizer 50kg','dap-fertilizer-50kg','Planting fertilizer','DAP planting fertilizer supplying nitrogen and phosphorus.','18-46-0','Follow soil test or agronomist guidance.','50 kg',3800,NULL,30,5,'https://images.unsplash.com/photo-1592982537447-6f2a6a0c7f1c?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='pesticides'),'TA-CRP-RND-1L','Roundup Herbicide 1L','roundup-herbicide-1l','Broad-spectrum weed control','Systemic weed control product for approved field uses.','Glyphosate','Follow the registered label and PPE requirements.','1 litre',1200,1450,25,5,'https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='vet'),'TA-VET-OXY-100','Oxytetracycline Injection 100ml','oxytetracycline-injection-100ml','Veterinary antibiotic','Veterinary antibiotic for professional diagnosis and prescribed use.','Oxytetracycline','Use only according to veterinary prescription.','100 ml',450,NULL,20,5,'https://images.unsplash.com/photo-1560800459-feb56ea59af3?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='seeds'),'TA-SEED-RIO-10G','Rio Grande Tomato Seeds 10g','rio-grande-tomato-seeds-10g','Determinate tomato seed','Tomato seed suitable for open-field and protected production.','Vegetable seed','Raise healthy seedlings before transplanting.','10 g',850,950,35,5,'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='equipment'),'TA-EQP-SPR-15','15L Knapsack Sprayer','15l-knapsack-sprayer','Manual crop sprayer','Durable knapsack sprayer for crop protection and foliar application.','Manual sprayer','Calibrate nozzle output and pressure before spraying.','15 litres',2800,NULL,18,3,'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='fertilizers'),'TA-FERT-CAN-50','CAN Fertilizer 50kg','can-fertilizer-50kg','Top-dressing fertilizer','CAN fertilizer for nitrogen supply in approved crops.','27% Nitrogen','Apply at the crop stage advised by agronomy guidance.','50 kg',2500,2850,40,5,'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='feed'),'TA-FEED-BST-70','Broiler Starter Mash 70kg','broiler-starter-mash-70kg','Poultry starter feed','Balanced starter feed for broiler chicks.','Broiler ration','Provide with clean water in a warm, hygienic brooder.','70 kg',3200,NULL,22,4,'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85',1),
((SELECT id FROM categories WHERE slug='seeds'),'TA-SEED-H614-2KG','H614D Hybrid Maize Seeds 2kg','h614d-hybrid-maize-seeds-2kg','Hybrid maize seed','High-yield hybrid maize seed for suitable Kenyan growing zones.','Hybrid maize seed','Plant at onset of rains at 75 cm x 25 cm.','2 kg',580,NULL,25,5,'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='fertilizers'),'TA-FERT-NPK1717-50','NPK 17-17-17 Fertilizer 50kg','npk-17-17-17-fertilizer-50kg','Balanced compound fertilizer','Balanced compound fertilizer for establishment and vegetative growth.','17-17-17','Use at crop-specific rates advised by soil test.','50 kg',3200,NULL,28,5,'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='pesticides'),'TA-CRP-CON-100','Confidor Insecticide 100ml','confidor-insecticide-100ml','Sucking-pest insecticide','Contact and systemic insecticide for approved pest control.','Imidacloprid','Use exactly according to crop label and resistance guidance.','100 ml',650,NULL,32,5,'https://images.unsplash.com/photo-1530836176759-5101a0ad3a05?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='pesticides'),'TA-CRP-RID-100','Ridomil Gold Fungicide 100g','ridomil-gold-fungicide-100g','Oomycete fungicide','Registered fungicide for labelled disease control.','Metalaxyl-M + Mancozeb','Mix and apply according to the registered product label.','100 g',850,NULL,16,4,'https://images.unsplash.com/photo-1530836176759-5101a0ad3a05?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='vet'),'TA-VET-IVM-50','Ivermectin Injection 50ml','ivermectin-injection-50ml','Veterinary antiparasitic','Veterinary antiparasitic for approved livestock species.','Ivermectin','Use under veterinary guidance and observe withdrawal periods.','50 ml',520,NULL,24,5,'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='feed'),'TA-FEED-LYR-70','Layer Mash 70kg','layer-mash-70kg','Laying-hen feed','Complete feed supporting egg production and shell quality.','Layer ration','Provide continuously with clean water.','70 kg',2900,NULL,20,4,'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='seeds'),'TA-SEED-ONION-100','Red Creole Onion Seeds 100g','red-creole-onion-seeds-100g','Red onion seed','Open-pollinated red onion seed for nursery and transplanting.','Vegetable seed','Raise nursery seedlings, harden and transplant.','100 g',450,NULL,30,5,'https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='equipment'),'TA-EQP-SPR-8','8L Hand Sprayer','8l-hand-sprayer','Compact hand sprayer','Compact sprayer for small farms and garden work.','Manual sprayer','Inspect seals and calibrate nozzle output.','8 litres',1200,NULL,12,3,'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='vet'),'TA-VET-MVIT-50','Multivitamin Injection 50ml','multivitamin-injection-50ml','Veterinary multivitamin','Supportive veterinary vitamin preparation for professional use.','Vitamin complex','Administer according to veterinary prescription.','50 ml',380,NULL,26,5,'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=900&q=85',0),
((SELECT id FROM categories WHERE slug='fertilizers'),'TA-FERT-MAVUNO-50','Mavuno Planting Fertilizer 50kg','mavuno-planting-fertilizer-50kg','Planting fertilizer','Planting-stage crop nutrition fertilizer.','Balanced blend','Apply as directed without excessive seed contact.','50 kg',3500,NULL,18,4,'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=85',1)
ON DUPLICATE KEY UPDATE
  name=VALUES(name),
  price=VALUES(price),
  compare_at_price=VALUES(compare_at_price),
  stock_quantity=VALUES(stock_quantity);
