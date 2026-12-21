'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, CalendarDays, CheckCircle2, CircleUserRound, Home, MapPin, MessageCircle, Minus, Package, Plus, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import styles from './KeduStorefront.module.css';
import KeduElectronicsProductVisual, { ELECTRONICS_PHOTO_COLOURS, ELECTRONICS_VIEW_OPTIONS } from './KeduElectronicsProductVisual';

const STORES = {
  'kedu-apartments': {
    kind: 'stay',
    eyebrow: 'DEMO STAY BOOKINGS',
    title: 'Explore sample stays',
    intro: 'Choose a fictional sample room, dates and guest count to try the booking flow.',
    action: 'Select demo stay',
    image: '/images/hero-taveta.webp',
    entries: [
      { id: 'stay-studio', title: 'Demo studio stay', subtitle: 'Fictional sample property A', location: 'DEMO LOCATION · not a real Kedu address', details: 'Sample layout · up to 2 guests · sample kitchenette', price: 3200, imageAlt: 'Illustrative demo landscape, not an apartment photo' },
      { id: 'stay-family', title: 'Demo family room', subtitle: 'Fictional sample property B', location: 'DEMO LOCATION · not a real Kedu address', details: 'Sample layout · up to 4 guests · sample parking', price: 5400, imageAlt: 'Illustrative demo landscape, not an apartment photo' },
    ],
  },
  'kedu-hardware': {
    kind: 'hardware',
    eyebrow: 'DEMO HARDWARE MATERIALS',
    title: 'Building materials for a sample project',
    intro: 'Browse fictional construction materials with sample specifications, units, stock and bulk price breaks. Try the basket, browser-only quote preview, demo delivery or collection, and simulated checkout.',
    action: 'Sign in to add to demo cart',
    image: '/images/hardware-demo-yard.webp',
    entries: [
      { id: 'demo-cement', title: 'Demo general-purpose cement', category: 'CEMENT', subtitle: 'Fictional sample bag · 50 kg', unitLabel: 'bag', details: 'Sample material listing · grade, strength, source and standards are not represented.', price: 850, stock: 120, bulkPriceTiers: [{ minQuantity: 50, unitPrice: 800 }], image: '/images/hardware-demo-cement.webp', imageAlt: 'Generated illustrative unbranded stacks of blank cement sacks' },
      { id: 'demo-rebar-y12', title: 'Demo ribbed rebar · Y12', category: 'REINFORCING STEEL', subtitle: 'Fictional sample bar · 12 mm × 12 m', unitLabel: 'bar', details: 'Illustrative reinforcement dimensions only · grade, weight and compliance are not certified or implied.', price: 1250, stock: 180, bulkPriceTiers: [{ minQuantity: 20, unitPrice: 1180 }], image: '/images/hardware-demo-rebar.webp', imageAlt: 'Generated illustrative bundle of ribbed steel reinforcing bars' },
      { id: 'demo-rebar-y10', title: 'Demo ribbed rebar · Y10', category: 'REINFORCING STEEL', subtitle: 'Fictional sample bar · 10 mm × 12 m', unitLabel: 'bar', details: 'Illustrative reinforcement dimensions only · grade, weight and compliance are not certified or implied.', price: 880, stock: 220, bulkPriceTiers: [{ minQuantity: 20, unitPrice: 820 }], image: '/images/hardware-demo-rebar.webp', imageAlt: 'Generated illustrative bundle of ribbed steel reinforcing bars' },
      { id: 'demo-roofing-sheet', title: 'Demo corrugated roofing sheet', category: 'ROOFING', subtitle: 'Fictional sample sheet · 2.5 m × 0.85 m · 30 gauge', unitLabel: 'sheet', details: 'Illustrative sheet size and gauge only · coating, coverage, supplier and performance are not specified.', price: 980, stock: 90, bulkPriceTiers: [{ minQuantity: 12, unitPrice: 920 }], image: '/images/hardware-demo-roofing.webp', imageAlt: 'Generated illustrative stack of unbranded corrugated roofing sheets' },
      { id: 'demo-concrete-block', title: 'Demo hollow concrete block', category: 'MASONRY', subtitle: 'Fictional sample block · 6 inch · sold per piece', unitLabel: 'piece', details: 'Illustrative masonry dimensions only · strength, curing and suitability are not certified or implied.', price: 110, stock: 600, bulkPriceTiers: [{ minQuantity: 50, unitPrice: 98 }], image: '/images/hardware-demo-blocks.webp', imageAlt: 'Generated illustrative hollow concrete blocks beside a blank binding-wire coil' },
      { id: 'demo-binding-wire', title: 'Demo galvanised binding wire', category: 'MASONRY', subtitle: 'Fictional sample coil · 25 kg', unitLabel: 'coil', details: 'Illustrative wire listing only · coating, diameter and source are not certified or implied.', price: 3800, stock: 35, bulkPriceTiers: [{ minQuantity: 5, unitPrice: 3500 }], image: '/images/hardware-demo-blocks.webp', imageAlt: 'Generated illustrative unbranded coil of binding wire' },
    ],
  },
  'kedu-millers': {
    kind: 'millers',
    eyebrow: 'KEDU MILLERS · FICTIONAL PRODUCT & SERVICE DEMO',
    title: 'Explore sample flour, oils & milling',
    intro: 'Browse concept listings for maize flour, porridge blends, sunflower oil, groundnut oil and customer-supplied grain milling. Every item and price is fictional; try the shared demo cart, wholesale quote preview, delivery or collection, and simulated checkout.',
    action: 'Sign in to add to demo cart',
    image: '/images/general-shop-demo-pantry.webp',
    entries: [
      { id: 'millers-demo-ugali-flour', title: 'Demo maize flour for ugali', category: 'MAIZE FLOUR', subtitle: 'Fictional sample pack · 2 kg', unitLabel: 'pack', details: 'Concept product only. Grain variety, milling specification, food-safety status, origin and availability are not verified.', price: 240, bulkPriceTiers: [{ minQuantity: 20, unitPrice: 215 }], image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Existing generated unbranded pantry-package visual; not a Kedu Millers product photo.' },
      { id: 'millers-demo-chapati-flour', title: 'Demo chapati-flour concept', category: 'FLOUR CONCEPT', subtitle: 'Fictional sample pack · 2 kg', unitLabel: 'pack', details: 'Illustrative flour concept only. Grain composition, recipe, texture, suitability and availability are not verified.', price: 280, bulkPriceTiers: [{ minQuantity: 20, unitPrice: 250 }], image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Existing generated unbranded pantry-package visual; not a Kedu Millers product photo.' },
      { id: 'millers-demo-porridge-blend', title: 'Demo multigrain porridge blend', category: 'PORRIDGE CONCEPT', subtitle: 'Fictional sample pack · 1 kg', unitLabel: 'pack', details: 'A fictional blend concept only. Ingredients, nutrition, allergens, food-safety controls and suitability for any age or health condition are unverified.', price: 320, bulkPriceTiers: [{ minQuantity: 20, unitPrice: 290 }], image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Existing generated unbranded pantry-package visual; not a Kedu Millers product photo.' },
      { id: 'millers-demo-sunflower-oil', title: 'Demo sunflower cooking oil', category: 'OILSEED PROCESSING', subtitle: 'Fictional sample bottle · 1 L', unitLabel: 'bottle', details: 'Illustrative oil product concept only. Extraction method, composition, quality, food approvals and availability are not verified.', price: 520, bulkPriceTiers: [{ minQuantity: 12, unitPrice: 480 }], image: '/images/general-shop-demo-cooking.webp', imageAlt: 'Existing generated unbranded cooking-oil visual; not a Kedu Millers product photo.' },
      { id: 'millers-demo-groundnut-oil', title: 'Demo groundnut cooking oil', category: 'OILSEED PROCESSING', subtitle: 'Fictional sample bottle · 500 ml', unitLabel: 'bottle', details: 'Illustrative oil product concept only. Groundnut allergen controls, extraction method, quality, food approvals and availability are not verified.', price: 430, bulkPriceTiers: [{ minQuantity: 12, unitPrice: 400 }], image: '/images/general-shop-demo-cooking.webp', imageAlt: 'Existing generated unbranded cooking-oil visual; not a Kedu Millers product photo.' },
      { id: 'millers-demo-toll-milling', title: 'Demo customer-supplied maize milling', category: 'MILLING SERVICE', subtitle: 'Fictional sample service · 10 kg lot', unitLabel: 'lot', details: 'Illustrative toll-milling service only. No plant, customer-grain intake, rate, production time or collection slot is confirmed.', price: 180, image: '/images/agriculture.webp', imageAlt: 'Illustrative agricultural landscape only; not a photo of a Kedu Millers plant or service.' },
    ],
  },
  'kedu-electronics': {
    kind: 'electronics',
    eyebrow: 'DEMO ELECTRONICS CATALOGUE',
    title: 'Consumer electronics for everyday use',
    intro: 'Explore fictional sample devices with illustrative specifications, accessories, colour options, stock, and warranty examples. Sign in to try the browser-only cart, Kedu Logistics tracking journey, and simulated checkout.',
    action: 'Sign in to add to demo cart',
    image: '/images/electronics-demo-showroom.webp',
    entries: [
      { id: 'demo-smartphone', title: 'Demo 6.6-inch 4G smartphone', category: 'SMARTPHONES', subtitle: 'Fictional sample · 128 GB storage · 6 GB memory', brand: 'Kedu Demo Series · invented example brand', details: 'Illustrative everyday smartphone listing with a large FHD+ display, 50 MP main-camera example and USB-C charging. No real handset model is represented.', price: 18990, stock: 14, warranty: 'Illustrative 12-month sample warranty; not a Kedu commitment.', accessories: 'Demo box contents: USB-C cable, sample charger, clear case and quick-start sheet.', specifications: ['6.6-inch FHD+ display · sample specification', '4G LTE · dual SIM sample configuration', '6 GB RAM · 128 GB storage', '50 MP main camera · illustrative spec', '5,000 mAh battery · USB-C'], colours: ['Graphite', 'Glacier silver', 'Forest green'], gallery: [{ label: 'Front view', image: '/images/electronics-demo-smartphone-front.webp', colour: 'Graphite' }], image: '/images/electronics-demo-smartphone-front.webp', imageAlt: 'Generated unbranded illustrative smartphone, front view' },
      { id: 'demo-laptop', title: 'Demo 14-inch student laptop', category: 'LAPTOPS', subtitle: 'Fictional sample · 512 GB SSD · 8 GB memory', brand: 'Kedu Demo Series · invented example brand', details: 'Illustrative compact notebook example for office work, study and browsing. Actual processor generation, battery life and software support are not specified.', price: 64900, stock: 7, warranty: 'Illustrative 12-month sample warranty; not a Kedu commitment.', accessories: 'Sample inclusions: USB-C charger and basic sleeve. Mouse and software sold separately in the fictional demo.', specifications: ['14-inch FHD display · sample specification', '8 GB memory · 512 GB NVMe SSD', 'Wi-Fi 6 · Bluetooth sample feature set', 'USB-C, 2 × USB-A, HDMI and audio port', 'Silver demo finish · no exact manufacturer model'], colours: ['Silver', 'Graphite'], gallery: [{ label: 'Open front view', image: '/images/electronics-demo-laptop-front.webp', colour: 'Silver' }], image: '/images/electronics-demo-laptop-front.webp', imageAlt: 'Generated unbranded illustrative open silver laptop' },
      { id: 'demo-smart-tv', title: 'Demo 43-inch 4K smart television', category: 'TV & HOME ENTERTAINMENT', subtitle: 'Fictional sample · UHD display · Wi-Fi', brand: 'Kedu Demo Series · invented example brand', details: 'Illustrative slim-bezel television listing with a sample 4K panel and smart streaming functions. Apps, broadcast compatibility and refresh rate are not guaranteed.', price: 42900, stock: 5, warranty: 'Illustrative 24-month sample warranty; not a Kedu commitment.', accessories: 'Sample inclusions: remote control, two feet, power cable and setup leaflet. Wall mount is shown as an optional accessory example.', specifications: ['43-inch LED panel · 3,840 × 2,160 sample resolution', 'Sample HDR support · exact formats not verified', 'Dual-band Wi-Fi · Bluetooth sample feature', '3 × HDMI · 2 × USB · optical audio', 'Approximate demo dimensions: 96 × 56 cm without feet'], colours: ['Black bezel'], gallery: [{ label: 'Front view', image: '/images/electronics-demo-tv-front.webp', colour: 'Black bezel' }], image: '/images/electronics-demo-tv-front.webp', imageAlt: 'Generated unbranded illustrative 43-inch television, front view' },
      { id: 'demo-earbuds', title: 'Demo true-wireless earbuds', category: 'AUDIO', subtitle: 'Fictional sample · Bluetooth · charging case', brand: 'Kedu Demo Series · invented example brand', details: 'Illustrative pocket-sized wireless audio product with a compact case and touch controls. Battery duration and microphone performance are sample claims only.', price: 4850, stock: 22, warranty: 'Illustrative 6-month sample warranty; not a Kedu commitment.', accessories: 'Sample inclusions: charging case, USB-C cable and three sizes of silicone ear tips.', specifications: ['Bluetooth 5.3 sample specification', 'Up to 5 hours playback per charge · illustrative', 'USB-C case · sample total 24-hour listening claim', 'Touch controls · call microphone example', 'White sample finish · water-resistance rating not stated'], colours: ['White', 'Graphite'], gallery: [{ label: 'Front view', image: '/images/electronics-demo-earbuds-front.webp', colour: 'White' }], image: '/images/electronics-demo-earbuds-front.webp', imageAlt: 'Generated unbranded illustrative white wireless earbuds and open charging case' },
    ],
  },
  'kedu-general-shop': {
    kind: 'general-shop',
    eyebrow: 'DEMO GENERAL SHOP CATALOGUE',
    title: 'Everyday groceries and home essentials',
    intro: 'Browse fictional pantry and household listings, view a sample weekly offer, then try the demo cart with sample delivery or collection.',
    action: 'Sign in to add to demo cart',
    image: '/images/general-shop-demo-store.webp',
    entries: [
      { id: 'demo-maize-flour', title: 'Demo maize flour', category: 'PANTRY', subtitle: 'Fictional sample pack · 2 kg', details: 'Illustrative grocery listing only · no real brand or product is represented.', price: 210, stock: 18, image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Generated illustrative unbranded pantry-staple assortment' },
      { id: 'demo-rice', title: 'Demo long-grain rice', category: 'PANTRY', subtitle: 'Fictional sample pack · 2 kg', details: 'Illustrative grocery listing only · product, price and availability are not real.', price: 380, stock: 14, image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Generated illustrative unbranded pantry-staple assortment' },
      { id: 'demo-cooking-oil', title: 'Demo cooking oil', category: 'COOKING', subtitle: 'Fictional sample bottle · 1 L', details: 'Illustrative household grocery listing only · no brand or product specification is implied.', price: 340, stock: 16, image: '/images/general-shop-demo-cooking.webp', imageAlt: 'Generated illustrative unbranded cooking-oil bottle and sugar pouch' },
      { id: 'demo-black-tea', title: 'Demo black tea', category: 'PANTRY', subtitle: 'Fictional sample pack · 500 g', details: 'Illustrative grocery listing only · no brand, origin or product claim is implied.', price: 260, stock: 11, image: '/images/general-shop-demo-pantry.webp', imageAlt: 'Generated illustrative unbranded pantry-staple assortment' },
      { id: 'demo-laundry-powder', title: 'Demo laundry powder', category: 'HOUSEHOLD', subtitle: 'Fictional sample pack · 1 kg', details: 'Illustrative household listing only · no brand or cleaning-performance claim is implied.', price: 290, stock: 12, image: '/images/general-shop-demo-household.webp', imageAlt: 'Generated illustrative unbranded household-care products' },
      { id: 'demo-home-care-bundle', title: 'Demo home-care bundle', category: 'HOUSEHOLD', subtitle: 'Fictional sample bundle · cleaning essentials', details: 'Illustrative demo bundle only · contents and availability are not real.', price: 890, originalPrice: 1090, offerLabel: 'Weekly essentials sample', stock: 8, image: '/images/general-shop-demo-household.webp', imageAlt: 'Generated illustrative unbranded household-care products' },
    ],
  },
  'kedu-foods': {
    kind: 'food',
    eyebrow: 'KEDU FOODS · FICTIONAL MENU DEMO',
    title: 'Build a sample meal order',
    intro: 'Explore fictional full-meal plates and a family tray, then try a sign-in-gated delivery simulation with Kedu Logistics. No live menu, kitchen or delivery coverage is confirmed.',
    action: 'Sign in to add to demo cart',
    image: '/images/kedu-foods-pilau.webp',
    entries: [
      { id: 'demo-meal-pilau-beef', title: 'Demo pilau & beef plate', category: 'FULL MEAL', subtitle: 'Fictional sample plate · pilau, beef and kachumbari', details: 'Illustrative menu example only. Recipe, ingredients, allergens, portion size and availability are not verified.', price: 620, image: '/images/kedu-foods-pilau.webp', imageAlt: 'Illustrative Unsplash stock photograph of a pilau-style rice and meat plate with salad; not a verified Kedu Foods menu item.' },
      { id: 'demo-meal-ugali-stew', title: 'Demo ugali & beef stew', category: 'FULL MEAL', subtitle: 'Fictional sample plate · ugali, stew and greens', details: 'Fictional full-meal example only. Ingredients, allergens, recipe, portion size and availability are not verified.', price: 540, mealArt: 'stew' },
      { id: 'demo-meal-rice-chicken', title: 'Demo rice & chicken', category: 'FULL MEAL', subtitle: 'Fictional sample plate · rice, chicken and vegetables', details: 'Fictional full-meal example only. Ingredients, allergens, recipe, portion size and availability are not verified.', price: 580, mealArt: 'chicken' },
      { id: 'demo-meal-rice-beans', title: 'Demo rice, beans & greens', category: 'FULL MEAL', subtitle: 'Fictional sample plate · rice, beans and leafy greens', details: 'Fictional full-meal example only. Ingredients, allergens, recipe, portion size and availability are not verified.', price: 420, mealArt: 'greens' },
      { id: 'demo-meal-family-tray', title: 'Demo family meal tray', category: 'SHARED MEAL', subtitle: 'Fictional sample tray · rice, chicken and vegetables', unitLabel: 'tray', details: 'Illustrative sharing-tray example only. Serving count, ingredients, allergens and availability are not verified.', price: 1850, mealArt: 'family' },
    ],
  },
  'kedu-bites': {
    kind: 'bites',
    eyebrow: 'KEDU BITES · FICTIONAL SNACK DEMO',
    title: 'Explore sample snacks & supplies',
    intro: 'Browse fictional snack portions and group-supply examples, then try a sign-in-gated delivery or collection simulation with Kedu Logistics. No live menu, joint or delivery coverage is confirmed.',
    action: 'Sign in to add to demo cart',
    image: '/images/agriculture.webp',
    entries: [
      { id: 'demo-bites-groundnuts', title: 'Demo roasted groundnuts', category: 'GROUNDNUTS', subtitle: 'Fictional sample cup · 100 g', unitLabel: 'cup', details: 'Illustrative snack example only. Ingredients, allergens, recipe, pack size and availability are not verified.', price: 80, biteArt: 'groundnuts', bulkPriceTiers: [{ minQuantity: 25, unitPrice: 70 }] },
      { id: 'demo-bites-doughnuts', title: 'Demo sugar doughnut', category: 'DOUGHNUTS', subtitle: 'Fictional sample · 1 piece', unitLabel: 'piece', details: 'Illustrative snack example only. Recipe, ingredients, allergens, size and availability are not verified.', price: 50, biteArt: 'doughnut', bulkPriceTiers: [{ minQuantity: 20, unitPrice: 45 }] },
      { id: 'demo-bites-chips', title: 'Demo masala chips portion', category: 'CHIPS', subtitle: 'Fictional sample portion · regular', unitLabel: 'portion', details: 'Illustrative prepared snack example only. Portion, seasoning, allergens and availability are not verified.', price: 160, biteArt: 'chips', bulkPriceTiers: [{ minQuantity: 10, unitPrice: 145 }] },
      { id: 'demo-bites-choma', title: 'Demo meat choma skewer', category: 'MEAT CHOMA', subtitle: 'Fictional sample skewer · 1 piece', unitLabel: 'skewer', details: 'Illustrative snack example only. Meat source, recipe, ingredients, allergens and food-safety status are not represented.', price: 180, biteArt: 'choma', bulkPriceTiers: [{ minQuantity: 10, unitPrice: 165 }] },
      { id: 'demo-bites-kebab', title: 'Demo beef kebab', category: 'KEBABS', subtitle: 'Fictional sample · 1 skewer', unitLabel: 'skewer', details: 'Illustrative snack example only. Ingredients, allergens, recipe and availability are not verified.', price: 200, biteArt: 'kebab', bulkPriceTiers: [{ minQuantity: 10, unitPrice: 185 }] },
      { id: 'demo-bites-smokie', title: 'Demo smokie', category: 'SMOKIE', subtitle: 'Fictional sample · 1 piece', unitLabel: 'piece', details: 'Illustrative snack example only. Brand, ingredients, allergens, preparation and availability are not verified.', price: 70, biteArt: 'smokie', bulkPriceTiers: [{ minQuantity: 20, unitPrice: 60 }] },
      { id: 'demo-bites-samosa', title: 'Demo samosa', category: 'SAMOSA', subtitle: 'Fictional sample · 1 piece', unitLabel: 'piece', details: 'Illustrative snack example only. Filling, ingredients, allergens, recipe and availability are not verified.', price: 60, biteArt: 'samosa', bulkPriceTiers: [{ minQuantity: 25, unitPrice: 50 }] },
      { id: 'demo-bites-mixed-box', title: 'Demo mixed snack box', category: 'GROUP SUPPLY', subtitle: 'Fictional sample box · 10 assorted bites', unitLabel: 'box', details: 'Illustrative group-supply example only. Contents, serving count, allergen information and availability are not verified.', price: 850, biteArt: 'mix', bulkPriceTiers: [{ minQuantity: 5, unitPrice: 790 }] },
    ],
  },
  'kedu-farms': {
    kind: 'farms',
    eyebrow: 'KEDU FARMS · FICTIONAL PRODUCE DEMO',
    title: 'Browse sample farm produce',
    intro: 'Try browsing and ordering from this entirely fictional produce catalogue. The listings, quantities, prices, stock and sample fulfilment options are invented for the demo and do not describe what the three Kedu farms currently grow or have available.',
    action: 'Sign in to add to demo cart',
    image: '/images/farms-demo-market.webp',
    entries: [
      { id: 'demo-farm-tomatoes', title: 'Demo tomatoes', category: 'FRUITING VEGETABLES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, grade, harvest date, origin and availability are not verified.', price: 95, stock: 40, image: '/images/farms-demo-tomatoes.webp', imageAlt: 'Representative Pexels stock photo of tomatoes and peppers; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-onions', title: 'Demo onions', category: 'BULB VEGETABLES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, size, grade, harvest date and availability are not verified.', price: 110, stock: 35, image: '/images/farms-demo-assorted.webp', imageAlt: 'Representative Unsplash stock photo of assorted vegetables; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-green-pepper', title: 'Demo green pepper', category: 'FRUITING VEGETABLES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, grade, harvest date, origin and availability are not verified.', price: 170, stock: 24, image: '/images/farms-demo-tomatoes.webp', imageAlt: 'Representative Pexels stock photo of tomatoes and peppers; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-maize', title: 'Demo maize grain', category: 'GRAINS', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Grain type, moisture, grade, origin and availability are not verified.', price: 85, stock: 50, image: '/images/farms-demo-market.webp', imageAlt: 'Representative Pexels stock photo of a vegetable market; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-beans', title: 'Demo dry beans', category: 'PULSES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Bean variety, grade, origin, pack size and availability are not verified.', price: 190, stock: 32, image: '/images/farms-demo-assorted.webp', imageAlt: 'Representative Unsplash stock photo of assorted vegetables; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-spinach', title: 'Demo spinach', category: 'LEAFY GREENS', subtitle: 'Fictional sample bunch · 1 bunch', unitLabel: 'bunch', details: 'Illustrative catalogue entry only. Bunch size, growing method, harvest date and availability are not verified.', price: 60, stock: 30, image: '/images/farms-demo-market.webp', imageAlt: 'Representative Pexels stock photo of a vegetable market; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-carrots', title: 'Demo carrots', category: 'ROOT VEGETABLES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, grade, size, harvest date and availability are not verified.', price: 105, stock: 28, image: '/images/farms-demo-assorted.webp', imageAlt: 'Representative Unsplash stock photo of assorted vegetables; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-garlic', title: 'Demo garlic', category: 'BULB VEGETABLES', subtitle: 'Fictional sample unit · 500 g', unitLabel: 'pack', details: 'Illustrative catalogue entry only. Variety, grade, pack size and availability are not verified.', price: 180, stock: 20, image: '/images/farms-demo-assorted.webp', imageAlt: 'Representative Unsplash stock photo of assorted vegetables; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-groundnuts', title: 'Demo groundnuts', category: 'PULSES & NUTS', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Whether in-shell or shelled, grade, origin and availability are not verified.', price: 280, stock: 18, image: '/images/farms-demo-market.webp', imageAlt: 'Representative Pexels stock photo of a vegetable market; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-potatoes', title: 'Demo potatoes', category: 'ROOT VEGETABLES', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, grade, size, harvest date and availability are not verified.', price: 90, stock: 45, image: '/images/farms-demo-assorted.webp', imageAlt: 'Representative Unsplash stock photo of assorted vegetables; not Kedu produce or a photo of this sample listing.' },
      { id: 'demo-farm-bananas', title: 'Demo bananas', category: 'FRUIT', subtitle: 'Fictional sample unit · 1 kg', unitLabel: 'kg', details: 'Illustrative catalogue entry only. Variety, ripeness, origin, bunch size and availability are not verified.', price: 120, stock: 26, image: '/images/farms-demo-market.webp', imageAlt: 'Representative Pexels stock photo of a vegetable market; not Kedu produce or a photo of this sample listing.' },
    ],
  },
  'kedu-agrovet': {
    kind: 'agrovet',
    eyebrow: 'DEMO AGROVET CATALOGUE',
    title: 'Browse sample agricultural inputs',
    intro: 'Explore fictional seed, crop-nutrition and animal-health listings, with sample pack sizes and inventory, then try demo fulfilment and checkout.',
    action: 'Sign in to add to demo cart',
    image: '/images/agrovet-demo-store.webp',
    entries: [
      { id: 'demo-seed-pack', title: 'Demo maize seed pack', category: 'SEEDS', subtitle: 'Fictional sample pack · 2 kg', details: 'Sample seed listing only · no variety, germination or treatment information is implied.', price: 1450, stock: 28, image: '/images/agrovet-demo-seeds.webp', imageAlt: 'Generated illustrative image of a blank fictional seed pack' },
      { id: 'demo-crop-nutrients', title: 'Demo crop-nutrition sack', category: 'CROP NUTRITION', subtitle: 'Fictional sample pack · 25 kg', details: 'Sample agricultural-input listing only · no composition, dosage or application guidance is implied.', price: 1850, stock: 16, image: '/images/agrovet-demo-nutrients.webp', imageAlt: 'Generated illustrative image of an unmarked fictional crop-input sack' },
      { id: 'demo-animal-health', title: 'Demo animal-health pack', category: 'ANIMAL HEALTH', subtitle: 'Fictional sample pack · 500 ml', details: 'Sample animal-health category only · no medicine, ingredient, dosage or treatment claim is implied.', price: 920, stock: 11, image: '/images/agrovet-demo-livestock-care.webp', imageAlt: 'Generated illustrative image of unlabelled fictional animal-care packaging' },
    ],
  },
  'kedu-properties': {
    kind: 'property',
    eyebrow: 'DEMO PROPERTY LISTINGS',
    title: 'Explore sample properties',
    intro: 'Try the property-interest and reservation flow with clearly fictional listings and sample prices.',
    action: 'Sign in to reserve demo interest',
    image: '/images/hero-taveta.webp',
    entries: [
      { id: 'demo-plot-a', title: 'Demo residential plot A', subtitle: 'Fictional plot · sample size 50 × 100 ft', location: 'DEMO LOCATION · not an actual Kedu listing', details: 'Sample listing only · ownership, title and availability are not real', price: 950000, deposit: 10000, imageAlt: 'Illustrative demo landscape, not an actual property listing photo' },
      { id: 'demo-plot-b', title: 'Demo residential plot B', subtitle: 'Fictional plot · sample size 1/8 acre', location: 'DEMO LOCATION · not an actual Kedu listing', details: 'Sample listing only · ownership, title and availability are not real', price: 1250000, deposit: 15000, imageAlt: 'Illustrative demo landscape, not an actual property listing photo' },
    ],
  },
};

const CUSTOMER_ACCOUNT = { id: 'customer', email: 'customer@kedu.demo', passcode: 'Kedu-Customer-Demo-2026' };
const HISTORY_KEY = 'kedu-storefront-demo-history-v1';
const CONTACT_NUMBER = '254115036535';

function formatKes(amount) {
  return `KES ${Number(amount || 0).toLocaleString('en-KE')}`;
}

function pluralizeUnit(unit, quantity) {
  if (quantity === 1) return unit;
  if (unit.endsWith('x') || unit.endsWith('ch') || unit.endsWith('sh')) return `${unit}es`;
  if (unit.endsWith('y') && !/[aeiou]y$/.test(unit)) return `${unit.slice(0, -1)}ies`;
  return `${unit}s`;
}

function getDemoDeliveryCharge(kind, currentFulfilment) {
  if (currentFulfilment !== 'delivery') return 0;
  return kind === 'hardware' ? 450 : kind === 'electronics' ? 350 : kind === 'food' || kind === 'bites' ? 100 : kind === 'farms' || kind === 'millers' ? 180 : 0;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysBetween(start, end) {
  if (!start || !end) return 0;
  return Math.round((new Date(`${end}T00:00:00`) - new Date(`${start}T00:00:00`)) / 86400000);
}

export default function KeduStorefront({ businessSlug, businessName }) {
  const store = STORES[businessSlug];
  const isGoodsStore = store?.kind === 'goods' || store?.kind === 'agrovet' || store?.kind === 'general-shop' || store?.kind === 'hardware' || store?.kind === 'electronics' || store?.kind === 'food' || store?.kind === 'bites' || store?.kind === 'farms' || store?.kind === 'millers';
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [pendingLine, setPendingLine] = useState(null);
  const [pendingQuoteEntry, setPendingQuoteEntry] = useState(null);
  const [quoteEntry, setQuoteEntry] = useState(null);
  const [quoteQuantity, setQuoteQuantity] = useState('1');
  const [quoteReceipt, setQuoteReceipt] = useState(null);
  const [cart, setCart] = useState([]);
  const [checkIn, setCheckIn] = useState(() => dateOffset(1));
  const [checkOut, setCheckOut] = useState(() => dateOffset(2));
  const [guests, setGuests] = useState('2');
  const [fulfilment, setFulfilment] = useState('delivery');
  const [demoAddress, setDemoAddress] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedColours, setSelectedColours] = useState({});
  const [selectedViews, setSelectedViews] = useState({});
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [trackingInput, setTrackingInput] = useState('');

  const total = useMemo(() => cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0), [cart]);
  const stayNights = daysBetween(checkIn, checkOut);
  const waMessage = encodeURIComponent(`Hello Kedu, I have a question about ${businessName}.`);

  useEffect(() => {
    let active = true;
    fetch('/api/os/demo-session', { cache: 'no-store' })
      .then((response) => response.json())
      .then((result) => {
        if (active && result.authenticated && result.account?.role === 'customer') setCustomer(result.account);
      })
      .catch(() => {})
      .finally(() => { if (active) setAuthChecked(true); });
    const historyLoad = window.setTimeout(() => {
      try {
        const saved = JSON.parse(window.localStorage.getItem(HISTORY_KEY) || '[]');
        if (active && Array.isArray(saved)) setHistory(saved.slice(0, 4));
      } catch { /* Demo history is best-effort and local to this browser. */ }
    }, 0);
    return () => { active = false; window.clearTimeout(historyLoad); };
  }, []);

  if (!store) return null;

  const trackingSteps = store.kind === 'food'
    ? ['Demo meal order received', 'In preparation at Kedu Foods', 'Handed to Kedu Logistics', 'On the way · sample Taita Taveta route', 'Delivered · demo journey complete']
    : store.kind === 'bites'
      ? ['Demo snack order received', 'Sample bites being prepared', 'Packed for Kedu Logistics', 'On the way · sample Taita Taveta route', 'Delivered · demo journey complete']
      : ['Demo order received', 'Being packed · sample fulfilment', 'Handed to Kedu Logistics', 'On the way · sample Taveta route', 'Delivered · demo journey complete'];

  function createCartLine(entry) {
    if (store.kind === 'stay') {
      if (stayNights < 1) {
        setError('Choose a check-out date after your check-in date.');
        return null;
      }
      return {
        id: entry.id,
        itemId: entry.id,
        name: entry.title,
        quantity: stayNights,
        unitPrice: entry.price,
        detail: `${checkIn} → ${checkOut} · ${stayNights} night${stayNights === 1 ? '' : 's'} · ${guests} guest${guests === '1' ? '' : 's'}`,
      };
    }
    if (store.kind === 'property') {
      return {
        id: entry.id,
        itemId: entry.id,
        name: `${entry.title} · demo reservation deposit`,
        quantity: 1,
        unitPrice: entry.deposit,
        detail: `Sample reservation deposit; sample listing price ${formatKes(entry.price)}. This does not reserve property.`,
      };
    }
    const colour = selectedColours[entry.id] || entry.colours?.[0];
    return { id: entry.id, itemId: entry.id, name: entry.title, quantity: 1, unitPrice: entry.price, listPrice: entry.price, bulkPriceTiers: entry.bulkPriceTiers || [], unitLabel: entry.unitLabel || '', maxQuantity: entry.stock || null, detail: [entry.subtitle, colour && `demo colour: ${colour}`].filter(Boolean).join(' · ') };
  }

  function priceForQuantity(entry, quantity) {
    const tier = [...(entry.bulkPriceTiers || [])].sort((a, b) => b.minQuantity - a.minQuantity).find((item) => quantity >= item.minQuantity);
    return tier?.unitPrice ?? entry.listPrice ?? entry.price;
  }

  function addLine(line) {
    setCart((current) => {
      if (!isGoodsStore) return [line];
      const found = current.find((item) => item.id === line.id);
      if (found) return current.map((item) => {
        if (item.id !== line.id) return item;
        const quantity = item.maxQuantity ? Math.min(item.maxQuantity, item.quantity + 1) : item.quantity + 1;
        return { ...item, quantity, unitPrice: priceForQuantity(item, quantity) };
      });
      return [...current, line];
    });
    setReceipt(null);
    setError('');
    setNotice(`${line.name} added to the demo cart.`);
  }

  function requestAction(entry) {
    const line = createCartLine(entry);
    if (!line) return;
    setError('');
    setPendingQuoteEntry(null);
    if (!customer) {
      setPendingLine(line);
      setLoginOpen(true);
      return;
    }
    addLine(line);
  }

  function openDemoQuote(entry) {
    setQuoteEntry(entry);
    setQuoteQuantity(String(entry.bulkPriceTiers?.[0]?.minQuantity || 1));
    setQuoteReceipt(null);
    setError('');
  }

  function requestDemoQuote(entry) {
    if (!customer) {
      setPendingLine(null);
      setPendingQuoteEntry(entry);
      setLoginOpen(true);
      return;
    }
    openDemoQuote(entry);
  }

  function createDemoQuote(event) {
    event.preventDefault();
    if (!quoteEntry || !customer) return;
    const quantity = Math.min(10000, Math.max(1, Math.floor(Number(quoteQuantity) || 1)));
    const unitPrice = priceForQuantity(quoteEntry, quantity);
    const reference = `KDH-Q-DEMO-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    setQuoteReceipt({ reference, product: quoteEntry.title, quantity, unitLabel: quoteEntry.unitLabel, unitPrice, total: unitPrice * quantity });
    setQuoteEntry(null);
    setQuoteQuantity('1');
    setNotice('Fictional quote preview created in this browser only. No quote was sent and no commitment was made.');
  }

  async function signInDemoCustomer() {
    if (!CUSTOMER_ACCOUNT) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/os/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: CUSTOMER_ACCOUNT.id, passcode: CUSTOMER_ACCOUNT.passcode }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.portal !== 'customer') throw new Error(result.error || 'Demo customer sign-in failed. Please try again.');
      const sessionResponse = await fetch('/api/os/demo-session', { cache: 'no-store' });
      const session = await sessionResponse.json();
      if (!session.authenticated || session.account?.role !== 'customer') throw new Error('The demo customer session could not be verified.');
      setCustomer(session.account);
      setLoginOpen(false);
      if (pendingLine) addLine(pendingLine);
      if (pendingQuoteEntry) openDemoQuote(pendingQuoteEntry);
      setPendingLine(null);
      setPendingQuoteEntry(null);
    } catch (loginError) {
      setError(loginError.message || 'Demo customer sign-in failed.');
    } finally {
      setBusy(false);
      setAuthChecked(true);
    }
  }

  async function signOutDemoCustomer() {
    await fetch('/api/os/demo-logout', { method: 'POST' }).catch(() => {});
    setCustomer(null);
    setCart([]);
    setQuoteEntry(null);
    setPendingQuoteEntry(null);
    setNotice('Signed out of the customer demo account.');
  }

  function removeLine(lineId) {
    setCart((current) => current.filter((line) => line.id !== lineId));
  }

  function changeQuantity(lineId, change) {
    setCart((current) => current.map((line) => {
      if (line.id !== lineId) return line;
      const nextQuantity = Math.max(1, line.quantity + change);
      const quantity = line.maxQuantity ? Math.min(line.maxQuantity, nextQuantity) : nextQuantity;
      return { ...line, quantity, unitPrice: priceForQuantity(line, quantity) };
    }));
  }

  function lookupDemoTracking(event) {
    event.preventDefault();
    const query = trackingInput.trim().toUpperCase();
    const match = history.find((item) => item.trackingNumber?.toUpperCase() === query || item.reference?.toUpperCase() === query);
    if (!match) {
      setTrackingOrder(null);
      setError(`No matching ${businessName} demo reference was found in this browser. Complete a sample checkout first, or use its saved tracking code.`);
      return;
    }
    setTrackingOrder(match);
    setError('');
    setNotice('Showing a fictional Kedu Logistics tracking journey stored in this browser only.');
  }

  function advanceDemoTracking() {
    if (!trackingOrder || trackingOrder.trackingStep >= 4) return;
    const updatedOrder = { ...trackingOrder, trackingStep: trackingOrder.trackingStep + 1 };
    const updatedHistory = history.map((item) => item.reference === updatedOrder.reference ? updatedOrder : item);
    setTrackingOrder(updatedOrder);
    setHistory(updatedHistory);
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory)); } catch { /* Demo progress remains available in memory. */ }
  }

  async function simulatePayment(event) {
    event.preventDefault();
    if (!cart.length || (isGoodsStore && fulfilment === 'delivery' && !demoAddress.trim())) {
      setError(isGoodsStore && fulfilment === 'delivery' ? 'Enter a sample demo delivery address to continue.' : 'Add a demo item before checkout.');
      return;
    }
    setBusy(true);
    setError('');
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    const reference = `KD-DEMO-${Date.now().toString(36).slice(-6).toUpperCase()}`;
    const deliveryCharge = getDemoDeliveryCharge(store.kind, fulfilment);
    const kindLabel = store.kind === 'stay' ? 'stay booking simulation' : store.kind === 'property' ? 'property-interest simulation' : store.kind === 'agrovet' ? 'Agrovet order simulation' : store.kind === 'general-shop' ? 'General Shop order simulation' : store.kind === 'electronics' ? 'Electronics order simulation' : store.kind === 'food' ? 'Kedu Foods meal-order simulation' : store.kind === 'bites' ? 'Kedu Bites snack-supply simulation' : store.kind === 'farms' ? 'Kedu Farms produce-order simulation' : store.kind === 'millers' ? 'Kedu Millers order simulation' : 'hardware order simulation';
    const demoReceipt = {
      reference,
      ...(store.kind === 'electronics' || ((store.kind === 'food' || store.kind === 'bites' || store.kind === 'millers') && fulfilment === 'delivery') ? { trackingNumber: `KD-LOG-DEMO-${Date.now().toString(36).slice(-5).toUpperCase()}`, trackingStep: 0 } : {}),
      business: businessName,
      summary: cart.map((line) => `${line.name} × ${line.quantity}`).join(', '),
      total: total + deliveryCharge,
      deliveryCharge,
      fulfilment,
      createdAt: new Date().toLocaleString('en-KE'),
      kindLabel,
    };
    const updatedHistory = [demoReceipt, ...history].slice(0, 4);
    setHistory(updatedHistory);
    try { window.localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory)); } catch { /* Demo history remains in memory for this view. */ }
    if (store.kind === 'electronics' || ((store.kind === 'food' || store.kind === 'bites' || store.kind === 'millers') && fulfilment === 'delivery')) setTrackingOrder(demoReceipt);
    setReceipt(demoReceipt);
    setCart([]);
    setDemoAddress('');
    setCheckoutOpen(false);
    setNotice(store.kind === 'food' && fulfilment === 'delivery' ? 'Kedu Foods meal-preparation and Kedu Logistics handoff simulation is ready; no real order, delivery or payment was created.' : store.kind === 'bites' && fulfilment === 'delivery' ? 'Kedu Bites snack supply and Kedu Logistics handoff simulation is ready; no real order, delivery or payment was created.' : store.kind === 'millers' && fulfilment === 'delivery' ? 'Kedu Millers dispatch and Kedu Logistics tracking simulation is ready; no real order, delivery or payment was created.' : store.kind === 'electronics' ? 'Checkout simulation finished. A fictional Kedu Logistics tracking journey is ready; no real order, delivery or payment was created.' : 'Simulation finished. No order, booking or payment was created.');
    setBusy(false);
  }

  const contactHref = `https://wa.me/${CONTACT_NUMBER}?text=${waMessage}`;
  const quoteCount = Math.min(10000, Math.max(1, Math.floor(Number(quoteQuantity) || 1)));
  const quoteUnitPrice = quoteEntry ? priceForQuantity(quoteEntry, quoteCount) : 0;
  const quoteTotal = quoteUnitPrice * quoteCount;
  const demoDeliveryCharge = getDemoDeliveryCharge(store.kind, fulfilment);
  const checkoutTotal = total + demoDeliveryCharge;

  return <section className={styles.section} id="demo-storefront" aria-labelledby="storefront-title">
    <div className={styles.wrap}>
      <div className={styles.demoBanner} role="note">
        <ShieldCheck size={18} aria-hidden="true" />
        <div><strong>Public storefront demo — fictional data only</strong><span>{store.kind === 'farms' ? 'Produce names, photos, units, prices, sample stock and fulfilment details are invented. Browsing is public; ordering requires the shared demo customer account. Nothing is sent to Kedu; no real order, stock reservation, M-PESA prompt or charge will be created. Do not enter real personal or delivery information.' : 'Listings, photos, specifications, prices, stock, bulk tiers and fees are made-up examples. Browsing is public; ordering and quote-preview actions use a shared demo customer account. Nothing is sent to Kedu; no order, quote request, stock reservation, M-PESA prompt or charge will be created. Do not enter real personal or delivery information.'}</span></div>
      </div>

      <div className={styles.headingRow}>
        <div><p className={styles.eyebrow}>{store.eyebrow}</p><h2 id="storefront-title">{store.title}</h2><p className={styles.intro}>{store.intro}</p></div>
        <div className={styles.accountBox}>
          <span className={styles.accountIcon}><CircleUserRound size={18} /></span>
          <div><strong>{customer ? 'Demo customer signed in' : 'Browse without an account'}</strong><small>{customer ? customer.email : store.kind === 'hardware' ? 'Sign in to use the demo cart or quote preview.' : 'Sign in only when you start an order or reservation.'}</small></div>
          {customer ? <button type="button" className={styles.textButton} onClick={signOutDemoCustomer}>Sign out</button> : <button type="button" className={styles.textButton} onClick={() => { setPendingLine(null); setLoginOpen(true); }}>Sign in</button>}
        </div>
      </div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={16} />{notice}</p>}
      {error && !loginOpen && !checkoutOpen && !quoteEntry && <p className={styles.error} role="alert">{error}</p>}

      {store.kind === 'electronics' && <div className={styles.electronicsIntroNote}><strong>Illustrative product data</strong><span>Fictional specifications, sample KES prices, colours and warranty examples are for prototype testing. Choose a representative photo or switch between product angles; sample finishes recolour the illustrative vector renders, not the original photo.</span><a href="#electronics-order-tracking">Track a demo order <ArrowRight size={14} /></a></div>}
      {store.kind === 'food' && <div className={styles.electronicsIntroNote}><strong>Fictional full-meal menu</strong><span>Sample dishes, prices, portions and KES 100 delivery charge are invented for this prototype. Tracking demonstrates Kedu Foods preparation followed by a Kedu Logistics handoff.</span><a href="#foods-order-tracking">Track a demo delivery <ArrowRight size={14} /></a></div>}
      {store.kind === 'bites' && <div className={styles.electronicsIntroNote}><strong>Fictional snack menu & supply examples</strong><span>Sample snack prices, bulk tiers and the KES 100 delivery charge are invented for this prototype. A delivery checkout creates only a browser-local Kedu Bites → Kedu Logistics demonstration.</span><a href="#bites-order-tracking">Track a demo delivery <ArrowRight size={14} /></a></div>}
      {store.kind === 'farms' && <div className={styles.electronicsIntroNote}><strong>Illustrative produce catalogue</strong><span>Every crop, unit, price, stock count, image and sample delivery option is fictional. This catalogue does not confirm that any of the three farms grow or have these products. Use the availability enquiry below for real supply questions.</span><a href="#farms-enquiry">Ask about real availability <ArrowRight size={14} /></a></div>}
      {store.kind === 'millers' && <div className={styles.electronicsIntroNote}><strong>Fictional product, wholesale & fulfilment examples</strong><span>All products, formulations, pack sizes, sample prices, wholesale breaks, delivery fees and availability are made-up examples. A delivery checkout creates only a browser-local tracking simulation.</span><a href="#millers-service-preview">Preview a customer milling brief <ArrowRight size={14} /></a></div>}

      {store.kind === 'stay' && <div className={styles.bookingBar}>
        <div className={styles.bookingField}><CalendarDays size={17} /><label>Check in<input type="date" value={checkIn} min={dateOffset(0)} onChange={(event) => setCheckIn(event.target.value)} /></label></div>
        <div className={styles.bookingField}><CalendarDays size={17} /><label>Check out<input type="date" value={checkOut} min={checkIn || dateOffset(0)} onChange={(event) => setCheckOut(event.target.value)} /></label></div>
        <div className={styles.bookingField}><CircleUserRound size={17} /><label>Guests<select value={guests} onChange={(event) => setGuests(event.target.value)}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option></select></label></div>
        <span className={styles.availabilityNote}>Demo dates only · no live availability check</span>
      </div>}

      <div className={styles.storeGrid}>
        <div className={styles.listingGrid}>
          {store.entries.map((entry) => {
            const viewOptions = ELECTRONICS_VIEW_OPTIONS[entry.id] || [];
            const selectedView = selectedViews[entry.id] || 'photo';
            const selectedColour = selectedColours[entry.id] || entry.colours?.[0];
            const viewLabel = viewOptions.find((option) => option.id === selectedView)?.label || 'Photo';
            const firstIllustratedView = viewOptions.find((option) => option.id !== 'photo')?.id || 'front';
            const stockUnit = entry.unitLabel === 'kg' ? 'kg' : pluralizeUnit(entry.unitLabel || 'unit', entry.stock);
            return <article className={styles.listingCard} key={entry.id}>
            <div className={`${styles.visual} ${store.kind === 'electronics' ? styles.visualElectronics : ''} ${store.kind === 'food' && !entry.image ? styles.foodVisual : ''} ${store.kind === 'bites' ? styles.biteVisual : ''}`} data-meal={store.kind === 'food' ? entry.mealArt || 'stew' : undefined} data-bite={store.kind === 'bites' ? entry.biteArt : undefined}>
              {store.kind === 'food' && !entry.image
                ? <div className={styles.foodPlate} aria-hidden="true"><span className={styles.foodCarbs} /><span className={styles.foodProtein} /><span className={styles.foodGreens} /><span className={styles.foodVeg} /></div>
                : store.kind === 'bites'
                  ? <div className={styles.biteSnackArt} aria-hidden="true"><span /><span /><span /><span /><span /></div>
                  : store.kind === 'electronics' && selectedView !== 'photo'
                  ? <KeduElectronicsProductVisual productId={entry.id} title={entry.title} colour={selectedColour} view={selectedView} />
                  : <Image src={entry.image || store.image} alt={entry.imageAlt} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 32vw" />}
              <span>{store.kind === 'food' ? entry.image ? 'UNSPLASH STOCK PHOTO · NOT KEDU FOOD' : 'STYLISED MENU ART · FICTIONAL' : store.kind === 'bites' ? 'STYLISED SNACK ART · FICTIONAL' : store.kind === 'farms' ? 'REPRESENTATIVE STOCK PHOTO · NOT KEDU FARMS' : store.kind === 'electronics' ? selectedView === 'photo' ? 'REPRESENTATIVE PHOTO' : `${viewLabel.toUpperCase()} · VECTOR VIEW` : 'ILLUSTRATIVE DEMO VISUAL'}</span>
            </div>
            <div className={styles.listingCopy}>
              <span className={styles.demoChip}>{store.kind === 'agrovet' || store.kind === 'general-shop' || store.kind === 'hardware' || store.kind === 'electronics' || store.kind === 'food' || store.kind === 'bites' || store.kind === 'farms' || store.kind === 'millers' ? `${entry.category} · DEMO ONLY` : 'SAMPLE LISTING · NOT REAL'}</span>
              <h3>{entry.title}</h3><p className={styles.subtitle}>{entry.subtitle}</p>
              {store.kind === 'electronics' && <p className={styles.brandNote}>Sample brand: {entry.brand}</p>}
              {entry.location && <p className={styles.location}><MapPin size={14} />{entry.location}</p>}
              <p className={styles.details}>{entry.details}</p>
              {store.kind === 'agrovet' || store.kind === 'general-shop' ? <p className={styles.stockNote}>Demo stock: {entry.stock} fictional sample units · not actual availability</p> : store.kind === 'hardware' ? <p className={styles.stockNote}>Demo stock: {entry.stock} fictional sample {entry.unitLabel}{entry.stock === 1 ? '' : 's'} · not actual availability</p> : store.kind === 'electronics' ? <p className={styles.stockNote}>Demo stock: {entry.stock} fictional sample units · not actual availability</p> : store.kind === 'farms' ? <p className={styles.stockNote}>Demo quantity: {entry.stock} fictional sample {stockUnit} · not actual availability</p> : null}
              {store.kind === 'electronics' && <>
                <div className={styles.anglePicker}>
                  <span>Sample product views</span>
                  <div role="group" aria-label={`Sample product views for ${entry.title}`}>
                    {viewOptions.map((option) => <button
                      key={option.id}
                      type="button"
                      className={`${styles.angleButton} ${selectedView === option.id ? styles.angleButtonSelected : ''}`}
                      aria-label={`Show ${option.label.toLowerCase()} view for ${entry.title}`}
                      aria-pressed={selectedView === option.id}
                      onClick={() => setSelectedViews((current) => ({ ...current, [entry.id]: option.id }))}
                    >{option.label}</button>)}
                  </div>
                  <small>{selectedView === 'photo' ? `One representative generated image · ${ELECTRONICS_PHOTO_COLOURS[entry.id]} sample finish.` : `${selectedColour} finish · schematic vector render, not a product photograph.`}</small>
                </div>
                <div className={styles.colourPicker}>
                  <span>Sample colour options</span>
                  <div>{entry.colours.map((colour) => <button
                    key={colour}
                    type="button"
                    className={`${styles.colourSwatch} ${selectedColour === colour ? styles.colourSwatchSelected : ''}`}
                    style={{ backgroundColor: colour.toLowerCase().includes('green') ? '#496f58' : colour.toLowerCase().includes('silver') ? '#c3cbd0' : colour.toLowerCase().includes('graphite') || colour.toLowerCase().includes('black') ? '#343d46' : '#f5f5f2' }}
                    aria-label={`Choose sample ${colour} colour`}
                    aria-pressed={selectedColour === colour}
                    onClick={() => {
                      setSelectedColours((current) => ({ ...current, [entry.id]: colour }));
                      if (selectedView === 'photo' && colour !== ELECTRONICS_PHOTO_COLOURS[entry.id]) {
                        setSelectedViews((current) => ({ ...current, [entry.id]: firstIllustratedView }));
                      }
                    }}
                  />)}</div>
                  <small>{selectedColour} finish · changing colour updates the illustrative renders and sample order description. The Photo view stays in its representative sample finish.</small>
                </div>
                <details className={styles.electronicsCardDetails}><summary>Specifications, accessories & warranty</summary><p className={styles.specLabel}>ILLUSTRATIVE SPECIFICATIONS</p><ul className={styles.specList}>{entry.specifications.map((specification) => <li key={specification}>{specification}</li>)}</ul><p><strong>Sample accessories:</strong> {entry.accessories}</p><p><strong>Sample warranty:</strong> {entry.warranty}</p><p className={styles.imageAngleNote}>Angle and colour options are schematic vector illustrations for this fictional demo, not photographs of verified products. Photo shows one representative generated image in the listed sample finish.</p></details>
              </>}
              {entry.offerLabel && <p className={styles.offerNote}><span>DEMO OFFER</span>{entry.offerLabel} · not a real promotion</p>}
              <div className={styles.priceRow}><span>{store.kind === 'stay' ? 'Sample rate' : store.kind === 'hardware' || store.kind === 'bites' || store.kind === 'farms' || store.kind === 'millers' ? `Fictional price / ${entry.unitLabel}` : store.kind === 'food' ? 'Fictional sample meal' : isGoodsStore ? 'Sample price' : 'Sample asking price'}</span><div className={styles.priceValues}>{entry.originalPrice && <s>{formatKes(entry.originalPrice)}</s>}<strong>{formatKes(entry.price)}{store.kind === 'stay' ? <small> / night</small> : null}</strong></div></div>
              {store.kind === 'hardware' && <p className={styles.bulkPriceNote}>Fictional bulk tiers: {entry.bulkPriceTiers.map((tier) => `${tier.minQuantity}+ · ${formatKes(tier.unitPrice)} / ${entry.unitLabel}`).join(' · ')}</p>}
              {store.kind === 'millers' && entry.bulkPriceTiers?.length > 0 && <p className={styles.bulkPriceNote}>Fictional wholesale example: {entry.bulkPriceTiers.map((tier) => `${tier.minQuantity}+ ${pluralizeUnit(entry.unitLabel, tier.minQuantity)} · ${formatKes(tier.unitPrice)} each`).join(' · ')}.</p>}
              {store.kind === 'bites' && <p className={styles.bulkPriceNote}>Fictional group rate: {entry.bulkPriceTiers.map((tier) => `${tier.minQuantity}+ ${pluralizeUnit(entry.unitLabel, tier.minQuantity)} · ${formatKes(tier.unitPrice)} each`).join(' · ')}. Adjust quantities in the demo cart.</p>}
              {store.kind === 'property' && <div className={styles.depositHint}>Demo reservation deposit: {formatKes(entry.deposit)} · no legal interest is created.</div>}
              {(store.kind === 'hardware' || (store.kind === 'millers' && entry.bulkPriceTiers?.length > 0)) ? <div className={styles.hardwareActions}>
                <button type="button" className={styles.actionButton} onClick={() => requestAction(entry)} disabled={!authChecked && !customer}>{!customer ? 'Sign in to add to demo cart' : 'Add to demo cart'} <ArrowRight size={16} /></button>
                <button type="button" className={styles.secondaryActionButton} onClick={() => requestDemoQuote(entry)} disabled={!authChecked && !customer}>{!customer ? 'Sign in for demo quote' : store.kind === 'millers' ? 'Preview wholesale quote' : 'Build a demo bulk quote'} <ArrowRight size={15} /></button>
              </div> : <button type="button" className={styles.actionButton} onClick={() => requestAction(entry)} disabled={!authChecked && !customer}>
                {!customer ? 'Sign in to continue' : store.kind === 'stay' ? 'Select demo stay' : store.kind === 'property' ? 'Start demo reservation' : 'Add to demo cart'} <ArrowRight size={16} />
              </button>}
            </div>
          </article>;
          })}
        </div>

        <aside className={styles.cartPanel} aria-label="Demo cart and customer account">
          <div className={styles.cartHead}><span><ShoppingBag size={18} /> DEMO CART</span><span className={styles.cartCount}>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></div>
          {!cart.length ? <div className={styles.emptyCart}><Package size={25} /><strong>Your demo cart is empty</strong><p>Choose a fictional sample item to test the checkout.</p></div> : <>
            <div className={styles.cartLines}>{cart.map((line) => <div className={styles.cartLine} key={line.id}><div><strong>{line.name}</strong><small>{line.detail}</small><span>{formatKes(line.unitPrice)}{line.unitLabel ? ` / ${line.unitLabel}` : ''} × {line.quantity}{line.bulkPriceTiers?.some((tier) => line.quantity >= tier.minQuantity) ? ' · demo bulk rate applied' : ''}</span></div><div className={styles.cartLineActions}>{isGoodsStore && <><button type="button" aria-label={`Decrease ${line.name} quantity`} onClick={() => changeQuantity(line.id, -1)}><Minus size={13} /></button><button type="button" aria-label={`Increase ${line.name} quantity`} onClick={() => changeQuantity(line.id, 1)} disabled={Boolean(line.maxQuantity && line.quantity >= line.maxQuantity)}><Plus size={13} /></button></>}<button type="button" aria-label={`Remove ${line.name}`} onClick={() => removeLine(line.id)}><X size={14} /></button></div></div>)}</div>
            <div className={styles.cartTotal}><span>Demo total</span><strong>{formatKes(total)}</strong></div>
            {(store.kind === 'hardware' || store.kind === 'electronics' || store.kind === 'food' || store.kind === 'bites' || store.kind === 'farms' || store.kind === 'millers') && <p className={styles.demoDeliveryNote}>Sample delivery: {formatKes(getDemoDeliveryCharge(store.kind, 'delivery'))} in this demo if delivery is selected at checkout; no live delivery rate or availability is represented.</p>}
            <button type="button" className={styles.actionButton} onClick={() => { if (!customer) { setLoginOpen(true); return; } setCheckoutOpen(true); }}>Continue to demo checkout <ArrowRight size={16} /></button>
          </>}
          <p className={styles.paymentNote}><ShieldCheck size={14} /> {store.kind === 'farms' ? 'No M-PESA PIN, card detail or real payment is requested. Any sample checkout and receipt stay in this browser only; no order or charge is created.' : 'No M-PESA PIN, card detail or real payment is requested. Quote previews remain in this browser and are never sent.'}</p>
        </aside>
      </div>

      {store.kind === 'stay' && <div className={styles.contactStrip}><div><strong>Need to speak to someone?</strong><span>Real caretaker contacts are not published in this demo. Contact the Kedu team instead.</span></div><a href={contactHref} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Contact Kedu</a></div>}
      {store.kind === 'property' && <p className={styles.legalNote}><Home size={15} /> This demo is not a real offer to sell land or property. No listing, deposit or payment creates a reservation, purchase agreement or ownership interest.</p>}

      {(store.kind === 'electronics' || store.kind === 'food' || store.kind === 'bites' || store.kind === 'millers') && <section className={styles.trackingPanel} id={store.kind === 'food' ? 'foods-order-tracking' : store.kind === 'bites' ? 'bites-order-tracking' : store.kind === 'millers' ? 'millers-order-tracking' : 'electronics-order-tracking'} aria-labelledby="tracking-title"><div className={styles.trackingHeading}><div><p className={styles.eyebrow}>KEDU LOGISTICS · DEMO ONLY</p><h3 id="tracking-title">{store.kind === 'food' ? 'From Kedu Foods preparation to delivery.' : store.kind === 'bites' ? 'From snack preparation to local delivery.' : store.kind === 'millers' ? 'From Millers dispatch to customer handoff.' : 'Follow a sample order journey.'}</h3><p>Tracking is a browser-only simulation. It does not connect to Kedu Logistics, a processing line, driver, live location or a real order.</p></div><span className={styles.trackingBadge}><Truck size={16} /> SIMULATED TRACKING</span></div><form className={styles.trackingSearch} onSubmit={lookupDemoTracking}><label htmlFor="tracking-reference">Demo order or tracking reference</label><div><input id="tracking-reference" value={trackingInput} onChange={(event) => setTrackingInput(event.target.value)} placeholder="KD-DEMO-… or KD-LOG-DEMO-…" autoComplete="off" /><button type="submit" className={styles.secondaryActionButton}>Find demo order <ArrowRight size={15} /></button></div></form>{trackingOrder && <div className={styles.trackingResult}><div className={styles.trackingReferences}><div><small>DEMO ORDER REFERENCE</small><strong>{trackingOrder.reference}</strong></div><div><small>KEDU LOGISTICS SAMPLE CODE</small><strong>{trackingOrder.trackingNumber}</strong></div></div><p className={styles.trackingStatus}><strong>Current sample status:</strong> {trackingSteps[trackingOrder.trackingStep || 0]}</p><ol className={styles.trackingTimeline}>{trackingSteps.map((stage, index) => <li key={stage} className={index < (trackingOrder.trackingStep || 0) ? styles.trackingStepDone : index === (trackingOrder.trackingStep || 0) ? styles.trackingStepCurrent : ''}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{stage}</strong><small>{index === (trackingOrder.trackingStep || 0) ? 'Current simulated step' : index < (trackingOrder.trackingStep || 0) ? 'Complete · demo event only' : 'Next sample milestone · not a live ETA'}</small></div></li>)}</ol><div className={styles.trackingControls}><span>No processing line, driver, route or delivery event is contacted.</span><button type="button" className={styles.actionButton} onClick={advanceDemoTracking} disabled={(trackingOrder.trackingStep || 0) >= trackingSteps.length - 1}>{(trackingOrder.trackingStep || 0) >= trackingSteps.length - 1 ? 'Demo journey complete' : 'Advance sample tracking'} <ArrowRight size={15} /></button></div></div>}</section>}

      {history.length > 0 && <div className={styles.history}><div><p className={styles.eyebrow}>THIS BROWSER ONLY</p><h3>Recent demo activity</h3></div><div className={styles.historyList}>{history.map((item) => <div key={item.reference}><span>{item.business}</span><strong>{formatKes(item.total)}</strong><small>{item.reference} · {item.createdAt}</small>{item.trackingNumber && <button type="button" className={styles.historyTrackButton} onClick={() => { setTrackingOrder(item); setTrackingInput(item.trackingNumber); }}>Open demo tracking · {item.trackingNumber}</button>}</div>)}</div></div>}
    </div>

    {loginOpen && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLoginOpen(false); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="customer-login-title">
      <button type="button" className={styles.closeButton} aria-label="Close sign-in dialog" onClick={() => setLoginOpen(false)}><X size={18} /></button>
      <span className={styles.dialogIcon}><CircleUserRound size={22} /></span><p className={styles.eyebrow}>KEDU CUSTOMER ACCOUNT · DEMO</p><h2 id="customer-login-title">Sign in to continue</h2>
      <p>Use the shared fictional customer account to test this business journey. The same demo identity works across these storefronts.</p>
      <div className={styles.demoIdentity}><small>DEMO CUSTOMER</small><strong>{CUSTOMER_ACCOUNT?.email}</strong></div>
      <div className={styles.dialogWarning}><ShieldCheck size={16} /><span>This is a public preview account, not real customer authentication. Do not submit real personal or payment information.</span></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="button" className={styles.actionButton} onClick={signInDemoCustomer} disabled={busy}>{busy ? 'Signing in…' : 'Continue with demo customer account'} <ArrowRight size={16} /></button>
    </section></div>}

    {checkoutOpen && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="demo-checkout-title">
      <button type="button" className={styles.closeButton} aria-label="Close checkout dialog" onClick={() => setCheckoutOpen(false)}><X size={18} /></button>
      <span className={styles.dialogIcon}><ShoppingBag size={21} /></span><p className={styles.eyebrow}>DEMO CHECKOUT · NO CHARGE</p><h2 id="demo-checkout-title">Review your demo {store.kind === 'stay' ? 'booking' : store.kind === 'property' ? 'reservation' : 'order'}</h2>
      <div className={styles.checkoutLines}>{cart.map((line) => <div key={line.id}><span>{line.name} × {line.quantity}<small>{line.detail}</small></span><strong>{formatKes(line.unitPrice * line.quantity)}</strong></div>)}</div>
      {isGoodsStore && <fieldset className={styles.fulfilment}><legend>Sample fulfilment</legend><label><input type="radio" name="fulfilment" value="delivery" checked={fulfilment === 'delivery'} onChange={() => setFulfilment('delivery')} /> Demo delivery</label><label><input type="radio" name="fulfilment" value="collection" checked={fulfilment === 'collection'} onChange={() => setFulfilment('collection')} /> Demo collection</label>{fulfilment === 'delivery' && <label className={styles.addressField}>Demo delivery location<input autoComplete="off" value={demoAddress} onChange={(event) => setDemoAddress(event.target.value)} placeholder="Enter a fictional sample address" required /></label>}</fieldset>}
      {store.kind === 'food' && fulfilment === 'delivery' && <div className={styles.checkoutInfo}><Truck size={16} /><span>Sample handoff: Kedu Foods meal preparation → Kedu Logistics delivery. This timeline is fictional and does not contact a kitchen or courier.</span></div>}
      {store.kind === 'bites' && fulfilment === 'delivery' && <div className={styles.checkoutInfo}><Truck size={16} /><span>Sample handoff: Kedu Bites snack preparation → Kedu Logistics delivery. This timeline is fictional and does not contact a snack joint or courier.</span></div>}
      {store.kind === 'millers' && fulfilment === 'delivery' && <div className={styles.checkoutInfo}><Truck size={16} /><span>Sample handoff: Kedu Millers product dispatch → Kedu Logistics delivery. This is a fictional flow, not a confirmed route or service.</span></div>}
      {store.kind === 'stay' && <div className={styles.checkoutInfo}><CalendarDays size={16} /><span>Dates: {checkIn} to {checkOut} · {stayNights} night{stayNights === 1 ? '' : 's'} · {guests} guest{guests === '1' ? '' : 's'}</span></div>}
      {store.kind === 'property' && <div className={styles.checkoutInfo}><Home size={16} /><span>This is a fictional deposit simulation only. No property will be held, sold or transferred.</span></div>}
      <div className={styles.paymentSimulation}><span className={styles.demoChip}>M-PESA SIMULATION</span><p>In a future live checkout, you would review the amount and confirm through a payment provider. This demo sends no STK prompt, collects no PIN and charges nothing.</p></div>
      {(store.kind === 'hardware' || store.kind === 'electronics' || store.kind === 'food' || store.kind === 'bites' || store.kind === 'farms' || store.kind === 'millers') && <div className={styles.deliveryCharge}><span>{fulfilment === 'delivery' ? 'Fictional sample delivery charge' : 'Demo collection charge'}</span><strong>{formatKes(demoDeliveryCharge)}</strong></div>}
      <div className={styles.checkoutTotal}><span>Demo total · no charge</span><strong>{formatKes(checkoutTotal)}</strong></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <button type="button" className={styles.actionButton} onClick={simulatePayment} disabled={busy}>{busy ? 'Running simulation…' : 'Simulate demo payment — no charge'} <ArrowRight size={16} /></button>
    </section></div>}

    {receipt && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="demo-receipt-title">
      <span className={styles.receiptIcon}><CheckCircle2 size={24} /></span><p className={styles.eyebrow}>SIMULATION COMPLETE · NOTHING WAS CHARGED</p><h2 id="demo-receipt-title">Demo reference created</h2><div className={styles.receiptRef}>{receipt.reference}</div><p>{receipt.summary}</p>
      {store.kind === 'food' && receipt.fulfilment === 'delivery' && <><div className={styles.checkoutInfo}><Truck size={16} /><span>Kedu Foods preparation → Kedu Logistics handoff · simulated only</span></div><div className={styles.deliveryCharge}><span>Fictional sample delivery fee</span><strong>{formatKes(receipt.deliveryCharge)}</strong></div>{receipt.trackingNumber && <p>Demo tracking reference: <strong>{receipt.trackingNumber}</strong></p>}</>}
      {store.kind === 'bites' && receipt.fulfilment === 'delivery' && <><div className={styles.checkoutInfo}><Truck size={16} /><span>Kedu Bites snack preparation → Kedu Logistics handoff · simulated only</span></div><div className={styles.deliveryCharge}><span>Fictional sample delivery fee</span><strong>{formatKes(receipt.deliveryCharge)}</strong></div>{receipt.trackingNumber && <p>Demo tracking reference: <strong>{receipt.trackingNumber}</strong></p>}</>}
      {store.kind === 'millers' && receipt.fulfilment === 'delivery' && <><div className={styles.checkoutInfo}><Truck size={16} /><span>Kedu Millers dispatch → Kedu Logistics handoff · simulated only</span></div><div className={styles.deliveryCharge}><span>Fictional sample delivery fee</span><strong>{formatKes(receipt.deliveryCharge)}</strong></div>{receipt.trackingNumber && <p>Demo tracking reference: <strong>{receipt.trackingNumber}</strong></p>}</>}
      <div className={styles.checkoutTotal}><span>Simulated amount</span><strong>{formatKes(receipt.total)}</strong></div><p className={styles.receiptWarning}>This is a browser-only demo receipt. It is not an order, booking, payment confirmation, land reservation or business commitment.</p><button type="button" className={styles.actionButton} onClick={() => setReceipt(null)}>Return to demo storefront <ArrowRight size={16} /></button>
    </section></div>}

    {quoteEntry && <div className={styles.overlay} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuoteEntry(null); }}><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="demo-quote-title">
      <button type="button" className={styles.closeButton} aria-label="Close demo quote form" onClick={() => setQuoteEntry(null)}><X size={18} /></button>
      <span className={styles.dialogIcon}><Package size={21} /></span><p className={styles.eyebrow}>BROWSER-ONLY BULK QUOTE PREVIEW</p><h2 id="demo-quote-title">Build a sample quote</h2>
      <p>{quoteEntry.title} · {quoteEntry.subtitle}. All rates and quantities below are fictional examples.</p>
      <form className={styles.quoteForm} onSubmit={createDemoQuote}>
        <label className={styles.quoteLabel}>Requested sample quantity ({quoteEntry.unitLabel}s)<input className={styles.quoteInput} type="number" min="1" max="10000" step="1" required value={quoteQuantity} onChange={(event) => setQuoteQuantity(event.target.value)} /></label>
        <div className={styles.quoteTiers}><strong>Fictional rate breaks</strong>{quoteEntry.bulkPriceTiers.map((tier) => <span key={tier.minQuantity}>{tier.minQuantity}+ {quoteEntry.unitLabel}s · {formatKes(tier.unitPrice)} each</span>)}<span>Below a tier: {formatKes(quoteEntry.price)} per {quoteEntry.unitLabel}</span></div>
        <div className={styles.quoteEstimate}><span>Illustrative rate for this quantity<br /><small>Not a binding offer or current market price</small></span><strong>{formatKes(quoteUnitPrice)} / {quoteEntry.unitLabel}</strong></div>
        <div className={styles.checkoutTotal}><span>Fictional sample value</span><strong>{formatKes(quoteTotal)}</strong></div>
        <div className={styles.dialogWarning}><ShieldCheck size={16} /><span>Creating this preview will not send a quote request, reserve stock or contact Kedu.</span></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button type="submit" className={styles.actionButton}>Create browser-only demo quote <ArrowRight size={16} /></button>
      </form>
    </section></div>}

    {quoteReceipt && <div className={styles.overlay} role="presentation"><section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="demo-quote-receipt-title">
      <span className={styles.receiptIcon}><CheckCircle2 size={24} /></span><p className={styles.eyebrow}>DEMO QUOTE · NOT SUBMITTED</p><h2 id="demo-quote-receipt-title">Sample quote preview</h2><div className={styles.receiptRef}>{quoteReceipt.reference}</div><p>{quoteReceipt.product} · {quoteReceipt.quantity} {quoteReceipt.unitLabel}{quoteReceipt.quantity === 1 ? '' : 's'} at {formatKes(quoteReceipt.unitPrice)} each.</p><div className={styles.checkoutTotal}><span>Fictional sample value</span><strong>{formatKes(quoteReceipt.total)}</strong></div><p className={styles.receiptWarning}>This quote exists only in the current browser session. It was not sent, saved to Kedu’s systems, checked against live stock or offered as a real price.</p><button type="button" className={styles.actionButton} onClick={() => setQuoteReceipt(null)}>Return to demo catalogue <ArrowRight size={16} /></button>
    </section></div>}
  </section>;
}
