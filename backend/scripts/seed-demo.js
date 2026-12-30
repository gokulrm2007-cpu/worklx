/**
 * DEMO / DEVELOPMENT SEED SCRIPT
 * Populates clearly labelled TEST accounts and realistic sample data.
 * Refuses to run in production unless --force-demo is explicitly passed.
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const {
  sequelize,
  User,
  ServiceCategory,
  WorkerProfile,
  WorkerService,
  Booking,
  BookingStatusHistory,
  Payment,
  Review,
  Conversation,
  Message,
  Notification,
  AdminSetting,
} = require('../models');

const forceDemo = process.argv.includes('--force-demo');
if (process.env.NODE_ENV === 'production' && !forceDemo) {
  console.error('REFUSED: Demo seed script will not run in production without --force-demo.');
  process.exit(1);
}

const CATEGORIES = [
  { name: 'Electrician', slug: 'electrician', icon: 'Zap', base_rate: 450, sort_order: 1, description: 'Wiring, switchboard repairs, inverter setup, lighting & electrical safety audits.' },
  { name: 'Plumber', slug: 'plumber', icon: 'Droplets', base_rate: 400, sort_order: 2, description: 'Leak detection, pipe fittings, bathroom installations & drain cleaning.' },
  { name: 'Carpenter', slug: 'carpenter', icon: 'Hammer', base_rate: 500, sort_order: 3, description: 'Custom furniture, doors, wardrobes, modular fittings & wood repairs.' },
  { name: 'Painter', slug: 'painter', icon: 'Paintbrush', base_rate: 420, sort_order: 4, description: 'Interior & exterior wall painting, waterproofing, texture & polish work.' },
  { name: 'Cleaning', slug: 'cleaning', icon: 'Sparkles', base_rate: 350, sort_order: 5, description: 'Deep home cleaning, kitchen & bathroom sanitization, sofa & carpet care.' },
  { name: 'AC Repair', slug: 'ac-repair', icon: 'Wind', base_rate: 550, sort_order: 6, description: 'AC servicing, gas refilling, installation, cooling issues & PCB diagnostics.' },
  { name: 'Appliance Repair', slug: 'appliance-repair', icon: 'Tv', base_rate: 480, sort_order: 7, description: 'Washing machine, refrigerator, microwave, geyser & RO purifier service.' },
  { name: 'Construction', slug: 'construction', icon: 'HardHat', base_rate: 650, sort_order: 8, description: 'Masonry, tiling, renovation, plastering, flooring & structural repairs.' },
  { name: 'Gardening', slug: 'gardening', icon: 'Leaf', base_rate: 320, sort_order: 9, description: 'Lawn mowing, landscaping, balcony gardens, pruning & plant maintenance.' },
  { name: 'Home Maintenance', slug: 'home-maintenance', icon: 'Home', base_rate: 380, sort_order: 10, description: 'General handyman jobs, drilling, curtain mounting, locks & minor fixes.' },
  { name: 'Mechanic', slug: 'mechanic', icon: 'Wrench', base_rate: 500, sort_order: 11, description: 'Two-wheeler & car servicing, jump starts, brake checks & diagnostics.' },
  { name: 'Computer Technician', slug: 'computer-technician', icon: 'Laptop', base_rate: 520, sort_order: 12, description: 'Laptop repair, OS setup, Wi-Fi networking, CCTV & data recovery.' },
];

const DEFAULT_SETTINGS = [
  { setting_key: 'platform_name', setting_value: 'WORKLX', group_name: 'platform', description: 'Marketplace display name' },
  { setting_key: 'platform_tagline', setting_value: 'Hire Trusted Skilled Workers', group_name: 'platform', description: 'Marketplace tagline' },
  { setting_key: 'service_fee_flat', setting_value: '49', group_name: 'fees', description: 'Flat customer service fee in INR' },
  { setting_key: 'platform_commission_percent', setting_value: '10', group_name: 'fees', description: 'Platform commission percentage' },
  { setting_key: 'currency', setting_value: 'INR', group_name: 'fees', description: 'Default currency' },
  { setting_key: 'support_email', setting_value: 'support@worklx.com', group_name: 'email', description: 'Support email address' },
  { setting_key: 'email_notifications_enabled', setting_value: 'true', group_name: 'email', description: 'Enable Nodemailer emails' },
  { setting_key: 'require_worker_approval', setting_value: 'true', group_name: 'platform', description: 'Require admin approval before workers appear verified' },
  { setting_key: 'mock_payment_notice', setting_value: 'TEST MODE payments do not charge real money.', group_name: 'payments', description: 'Mock payment banner' },
];

async function runDemoSeed({ skipExit = false } = {}) {
  await sequelize.authenticate();

  // Categories
  const categoryMap = {};
  for (const cat of CATEGORIES) {
    const [row] = await ServiceCategory.findOrCreate({
      where: { slug: cat.slug },
      defaults: { ...cat, is_active: true },
    });
    categoryMap[cat.slug] = row;
  }

  // Settings
  for (const s of DEFAULT_SETTINGS) {
    await AdminSetting.findOrCreate({
      where: { setting_key: s.setting_key },
      defaults: s,
    });
  }

  const demoPass = await bcrypt.hash('WorklxDemo@123', 10);

  // Admin (DEMO TEST ACCOUNT ONLY)
  const [admin] = await User.findOrCreate({
    where: { email: 'admin@worklx.test' },
    defaults: {
      full_name: 'WORKLX Demo Admin',
      phone: '+91 90000 00001',
      password_hash: demoPass,
      role: 'admin',
      city: 'Bengaluru',
      address: 'WORKLX HQ, Indiranagar, Bengaluru',
      is_email_verified: true,
    },
  });

  // Seekers
  const [seeker1] = await User.findOrCreate({
    where: { email: 'seeker@worklx.test' },
    defaults: {
      full_name: 'Ananya Sharma',
      phone: '+91 98765 43210',
      password_hash: demoPass,
      role: 'seeker',
      city: 'Bengaluru',
      address: '42, 12th Main Road, Indiranagar, Bengaluru 560038',
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop&crop=faces',
      is_email_verified: true,
    },
  });

  const [seeker2] = await User.findOrCreate({
    where: { email: 'rohan@worklx.test' },
    defaults: {
      full_name: 'Rohan Kulkarni',
      phone: '+91 98450 22334',
      password_hash: demoPass,
      role: 'seeker',
      city: 'Mumbai',
      address: '18B, Linking Road, Bandra West, Mumbai 400050',
      avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop&crop=faces',
      is_email_verified: true,
    },
  });

  // Demo Workers
  const workersData = [
    {
      email: 'worker@worklx.test',
      full_name: 'Rajesh Kumar',
      phone: '+91 98801 11223',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop&crop=faces',
      city: 'Bengaluru',
      address: 'Koramangala 4th Block, Bengaluru',
      lat: 12.9352,
      lng: 77.6245,
      catSlug: 'electrician',
      headline: 'Licensed Master Electrician & Smart Home Specialist',
      bio: '8+ years handling residential and commercial wiring, MCB panel upgrades, inverter installations, and emergency fault resolution across Bengaluru.',
      skills: ['Wiring', 'MCB Panel', 'Inverter Setup', 'LED Lighting', 'Earthing'],
      exp: 8,
      rate: 480,
      approval: 'approved',
      rating: 4.9,
      reviews: 42,
      jobs: 64,
      earnings: 58400,
      services: [
        { title: 'Switchboard Repair & Upgrade', price: 450, pricing_type: 'hourly', duration_minutes: 60 },
        { title: 'Full Home Electrical Safety Audit', price: 1299, pricing_type: 'fixed', duration_minutes: 120 },
        { title: 'Inverter / UPS Installation', price: 950, pricing_type: 'fixed', duration_minutes: 90 },
      ],
    },
    {
      email: 'suresh.plumber@worklx.test',
      full_name: 'Suresh Nair',
      phone: '+91 98802 33445',
      avatar_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&h=300&fit=crop&crop=faces',
      city: 'Bengaluru',
      address: 'HSR Layout Sector 2, Bengaluru',
      lat: 12.9121,
      lng: 77.6446,
      catSlug: 'plumber',
      headline: 'Precision Plumbing & Leak Resolution Expert',
      bio: 'Fast, clean plumbing solutions including concealed leak detection, bathroom fittings, water heater lines, and blockage removal.',
      skills: ['Leak Repair', 'Bathroom Fittings', 'Drain Cleaning', 'Water Tank', 'CPVC Piping'],
      exp: 6,
      rate: 420,
      approval: 'approved',
      rating: 4.7,
      reviews: 31,
      jobs: 49,
      earnings: 39200,
      services: [
        { title: 'Pipe Leak Inspection & Repair', price: 420, pricing_type: 'hourly', duration_minutes: 60 },
        { title: 'Tap / Mixer Replacement', price: 350, pricing_type: 'fixed', duration_minutes: 45 },
      ],
    },
    {
      email: 'vikram.carpenter@worklx.test',
      full_name: 'Vikram Singh',
      phone: '+91 98803 55667',
      avatar_url: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=300&fit=crop&crop=faces',
      city: 'Bengaluru',
      address: 'Whitefield Main Road, Bengaluru',
      lat: 12.9698,
      lng: 77.7499,
      catSlug: 'carpenter',
      headline: 'Modular Furniture & Door Repair Craftsman',
      bio: 'Skilled carpenter specializing in modular kitchen hinges, wardrobe assembly, custom shelves, and door lock alignment.',
      skills: ['Furniture Assembly', 'Door Locks', 'Modular Kitchen', 'Polishing', 'Shelving'],
      exp: 10,
      rate: 520,
      approval: 'approved',
      rating: 4.8,
      reviews: 28,
      jobs: 41,
      earnings: 46800,
      services: [
        { title: 'Door & Lock Alignment', price: 500, pricing_type: 'hourly', duration_minutes: 60 },
        { title: 'Wardrobe Assembly', price: 1499, pricing_type: 'fixed', duration_minutes: 180 },
      ],
    },
    {
      email: 'meera.clean@worklx.test',
      full_name: 'Meera Devi',
      phone: '+91 98804 77889',
      avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop&crop=faces',
      city: 'Bengaluru',
      address: 'Jayanagar 4th Block, Bengaluru',
      lat: 12.9299,
      lng: 77.5838,
      catSlug: 'cleaning',
      headline: 'Eco-Friendly Deep Home Cleaning Specialist',
      bio: 'Thorough, punctual deep cleaning using non-toxic disinfectants. Expert in kitchens, bathrooms, balconies, and sofa sanitization.',
      skills: ['Deep Cleaning', 'Kitchen Degreasing', 'Bathroom Sanitization', 'Sofa Care'],
      exp: 5,
      rate: 360,
      approval: 'approved',
      rating: 4.9,
      reviews: 54,
      jobs: 78,
      earnings: 51200,
      services: [
        { title: '2BHK Deep Home Cleaning', price: 2499, pricing_type: 'fixed', duration_minutes: 240 },
        { title: 'Hourly Cleaning Assistance', price: 360, pricing_type: 'hourly', duration_minutes: 60 },
      ],
    },
    {
      email: 'arjun.ac@worklx.test',
      full_name: 'Arjun Patel',
      phone: '+91 98805 99001',
      avatar_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=300&fit=crop&crop=faces',
      city: 'Mumbai',
      address: 'Andheri West, Mumbai',
      lat: 19.1197,
      lng: 72.8464,
      catSlug: 'ac-repair',
      headline: 'Certified Split & Window AC Technician',
      bio: 'Expert in foam-jet AC servicing, refrigerant gas refilling, inverter AC PCB troubleshooting, and new split AC installations.',
      skills: ['Foam Jet Service', 'Gas Refill', 'PCB Repair', 'Split AC Install'],
      exp: 7,
      rate: 580,
      approval: 'approved',
      rating: 4.8,
      reviews: 36,
      jobs: 57,
      earnings: 62500,
      services: [
        { title: 'Split AC Foam-Jet Servicing', price: 599, pricing_type: 'fixed', duration_minutes: 60 },
        { title: 'AC Diagnostics & Gas Check', price: 580, pricing_type: 'hourly', duration_minutes: 60 },
      ],
    },
    {
      email: 'kavya.tech@worklx.test',
      full_name: 'Kavya Menon',
      phone: '+91 98806 11220',
      avatar_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&h=300&fit=crop&crop=faces',
      city: 'Bengaluru',
      address: 'MG Road, Bengaluru',
      lat: 12.9756,
      lng: 77.6066,
      catSlug: 'computer-technician',
      headline: 'Laptop Hardware, Wi-Fi & CCTV Technician',
      bio: 'Fast on-site laptop upgrades, Windows/macOS troubleshooting, mesh Wi-Fi configuration, and home CCTV camera setup.',
      skills: ['Laptop Repair', 'SSD/RAM Upgrade', 'Mesh Wi-Fi', 'CCTV Setup', 'Data Recovery'],
      exp: 6,
      rate: 550,
      approval: 'approved',
      rating: 4.9,
      reviews: 24,
      jobs: 38,
      earnings: 41000,
      services: [
        { title: 'Laptop Tune-Up & Diagnostics', price: 550, pricing_type: 'hourly', duration_minutes: 60 },
        { title: 'Home Wi-Fi & Router Optimization', price: 799, pricing_type: 'fixed', duration_minutes: 75 },
      ],
    },
    {
      email: 'deepak.painter@worklx.test',
      full_name: 'Deepak Verma',
      phone: '+91 98807 44556',
      avatar_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&h=300&fit=crop&crop=faces',
      city: 'Delhi',
      address: 'Saket, New Delhi',
      lat: 28.5245,
      lng: 77.2066,
      catSlug: 'painter',
      headline: 'Interior Wall Painting & Waterproofing Pro',
      bio: 'Clean, zero-mess painting services with Asian Paints & Berger finishes, damp wall treatment, and designer accent walls.',
      skills: ['Interior Painting', 'Waterproofing', 'Putty & Primer', 'Texture Walls'],
      exp: 9,
      rate: 440,
      approval: 'approved',
      rating: 4.6,
      reviews: 19,
      jobs: 29,
      earnings: 33500,
      services: [
        { title: 'Room Repainting Consultation & Prep', price: 440, pricing_type: 'hourly', duration_minutes: 60 },
      ],
    },
    {
      email: 'pending.worker@worklx.test',
      full_name: 'Karthik Reddy',
      phone: '+91 98808 66778',
      avatar_url: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=300&h=300&fit=crop&crop=faces',
      city: 'Hyderabad',
      address: 'Madhapur, Hyderabad',
      lat: 17.4483,
      lng: 78.3915,
      catSlug: 'mechanic',
      headline: 'Two-Wheeler & Car Diagnostic Mechanic',
      bio: 'Doorstep bike and car tune-ups, battery jump starts, and oil changes. Pending admin credential verification.',
      skills: ['Car Diagnostics', 'Battery Service', 'Oil Change', 'Brake Repair'],
      exp: 4,
      rate: 460,
      approval: 'pending',
      rating: 0,
      reviews: 0,
      jobs: 0,
      earnings: 0,
      services: [
        { title: 'Doorstep Two-Wheeler Service', price: 699, pricing_type: 'fixed', duration_minutes: 90 },
      ],
    },
  ];

  const createdWorkers = [];
  for (const w of workersData) {
    const [u] = await User.findOrCreate({
      where: { email: w.email },
      defaults: {
        full_name: w.full_name,
        phone: w.phone,
        password_hash: demoPass,
        role: 'worker',
        city: w.city,
        address: w.address,
        avatar_url: w.avatar_url,
        is_email_verified: true,
      },
    });
    const cat = categoryMap[w.catSlug];
    const [wp] = await WorkerProfile.findOrCreate({
      where: { user_id: u.id },
      defaults: {
        category_id: cat.id,
        headline: w.headline,
        bio: w.bio,
        skills: w.skills,
        experience_years: w.exp,
        hourly_rate: w.rate,
        city: w.city,
        address: w.address,
        latitude: w.lat,
        longitude: w.lng,
        is_available: true,
        approval_status: w.approval,
        is_verified: w.approval === 'approved',
        approved_at: w.approval === 'approved' ? new Date() : null,
        avg_rating: w.rating,
        total_reviews: w.reviews,
        completed_jobs: w.jobs,
        total_earnings: w.earnings,
      },
    });

    const existingServices = await WorkerService.count({ where: { worker_profile_id: wp.id } });
    if (existingServices === 0) {
      for (const s of w.services) {
        await WorkerService.create({
          worker_profile_id: wp.id,
          category_id: cat.id,
          title: s.title,
          description: `${s.title} by ${w.full_name}`,
          price: s.price,
          pricing_type: s.pricing_type,
          duration_minutes: s.duration_minutes,
        });
      }
    }
    createdWorkers.push({ user: u, profile: wp });
  }

  // Sample completed booking + payment + review + conversation + notifications
  const existingBookings = await Booking.count();
  if (existingBookings === 0 && createdWorkers.length >= 2) {
    const w0 = createdWorkers[0];
    const w1 = createdWorkers[1];
    const today = new Date();
    const pastDate = new Date(today.getTime() - 5 * 86400000).toISOString().slice(0, 10);
    const futureDate = new Date(today.getTime() + 2 * 86400000).toISOString().slice(0, 10);

    const b1 = await Booking.create({
      booking_code: 'WLX-DEMO-1001',
      seeker_id: seeker1.id,
      worker_profile_id: w0.profile.id,
      worker_user_id: w0.user.id,
      category_id: w0.profile.category_id,
      service_title: 'Full Home Electrical Safety Audit',
      booking_date: pastDate,
      start_time: '10:00',
      end_time: '12:00',
      duration_hours: 2,
      service_address: seeker1.address,
      latitude: 12.9716,
      longitude: 77.6412,
      instructions: 'Please inspect the main MCB board and balcony socket.',
      hourly_rate: 480,
      subtotal: 960,
      service_fee: 49,
      platform_commission: 96,
      total_amount: 1009,
      status: 'Completed',
      payment_status: 'paid',
    });

    await BookingStatusHistory.bulkCreate([
      { booking_id: b1.id, from_status: null, to_status: 'Pending', changed_by: seeker1.id, note: 'Booking created' },
      { booking_id: b1.id, from_status: 'Pending', to_status: 'Accepted', changed_by: w0.user.id, note: 'Accepted by worker' },
      { booking_id: b1.id, from_status: 'Accepted', to_status: 'Confirmed', changed_by: seeker1.id, note: 'Payment verified (TEST MODE)' },
      { booking_id: b1.id, from_status: 'Confirmed', to_status: 'In Progress', changed_by: w0.user.id, note: 'Work started on site' },
      { booking_id: b1.id, from_status: 'In Progress', to_status: 'Completed', changed_by: w0.user.id, note: 'Job completed successfully' },
    ]);

    await Payment.create({
      booking_id: b1.id,
      seeker_id: seeker1.id,
      worker_user_id: w0.user.id,
      amount: 1009,
      currency: 'INR',
      platform_fee: 145,
      worker_payout: 864,
      payment_mode: 'mock_test',
      payment_method: 'test_mode',
      razorpay_order_id: 'order_test_demo_1001',
      razorpay_payment_id: 'pay_test_demo_1001',
      transaction_id: 'TXN-DEMO-1001',
      status: 'paid',
      metadata: { note: 'Sample TEST MODE transaction' },
    });

    await Review.create({
      booking_id: b1.id,
      seeker_id: seeker1.id,
      worker_profile_id: w0.profile.id,
      worker_user_id: w0.user.id,
      rating: 5,
      comment: 'Rajesh arrived right on time, diagnosed the tripping breaker in minutes, and neatly rewired the panel. Highly recommended!',
    });

    const conv1 = await Conversation.create({
      booking_id: b1.id,
      seeker_id: seeker1.id,
      worker_user_id: w0.user.id,
      last_message_at: new Date(),
      last_message_preview: 'Thank you for the 5-star review! Happy to help anytime.',
    });

    await Message.bulkCreate([
      {
        conversation_id: conv1.id,
        sender_id: seeker1.id,
        receiver_id: w0.user.id,
        body: 'Hi Rajesh, can you bring a 32A MCB just in case?',
        is_read: true,
        read_at: new Date(),
      },
      {
        conversation_id: conv1.id,
        sender_id: w0.user.id,
        receiver_id: seeker1.id,
        body: 'Yes Ananya, I will carry a spare 32A MCB and multimeter. See you at 10 AM.',
        is_read: true,
        read_at: new Date(),
      },
      {
        conversation_id: conv1.id,
        sender_id: w0.user.id,
        receiver_id: seeker1.id,
        body: 'Thank you for the 5-star review! Happy to help anytime.',
        is_read: false,
      },
    ]);

    const b2 = await Booking.create({
      booking_code: 'WLX-DEMO-1002',
      seeker_id: seeker1.id,
      worker_profile_id: w1.profile.id,
      worker_user_id: w1.user.id,
      category_id: w1.profile.category_id,
      service_title: 'Pipe Leak Inspection & Repair',
      booking_date: futureDate,
      start_time: '14:00',
      end_time: '16:00',
      duration_hours: 2,
      service_address: seeker1.address,
      latitude: 12.9716,
      longitude: 77.6412,
      instructions: 'Under-sink kitchen valve is dripping slowly.',
      hourly_rate: 420,
      subtotal: 840,
      service_fee: 49,
      platform_commission: 84,
      total_amount: 889,
      status: 'Accepted',
      payment_status: 'unpaid',
    });

    await BookingStatusHistory.bulkCreate([
      { booking_id: b2.id, from_status: null, to_status: 'Pending', changed_by: seeker1.id, note: 'Booking created' },
      { booking_id: b2.id, from_status: 'Pending', to_status: 'Accepted', changed_by: w1.user.id, note: 'Accepted by plumber' },
    ]);

    await Conversation.create({
      booking_id: b2.id,
      seeker_id: seeker1.id,
      worker_user_id: w1.user.id,
      last_message_at: new Date(),
      last_message_preview: 'Booking accepted. Ready for your kitchen valve check.',
    });

    // Pending booking for Rajesh so worker dashboard shows incoming request immediately
    const b3 = await Booking.create({
      booking_code: 'WLX-DEMO-1003',
      seeker_id: seeker2.id,
      worker_profile_id: w0.profile.id,
      worker_user_id: w0.user.id,
      category_id: w0.profile.category_id,
      service_title: 'Inverter / UPS Installation',
      booking_date: futureDate,
      start_time: '11:00',
      end_time: '13:00',
      duration_hours: 2,
      service_address: seeker2.address,
      latitude: 19.0596,
      longitude: 72.8295,
      instructions: 'Installing a 1500VA inverter in the utility area.',
      hourly_rate: 480,
      subtotal: 960,
      service_fee: 49,
      platform_commission: 96,
      total_amount: 1009,
      status: 'Pending',
      payment_status: 'unpaid',
    });
    await BookingStatusHistory.create({
      booking_id: b3.id,
      from_status: null,
      to_status: 'Pending',
      changed_by: seeker2.id,
      note: 'Awaiting worker confirmation',
    });

    await Notification.bulkCreate([
      {
        user_id: seeker1.id,
        type: 'booking_accepted',
        title: 'Booking Accepted',
        message: 'Suresh Nair accepted your Pipe Leak Inspection & Repair booking (WLX-DEMO-1002).',
        link: `/bookings/${b2.id}`,
        is_read: false,
      },
      {
        user_id: w0.user.id,
        type: 'booking_created',
        title: 'New Booking Request',
        message: 'Rohan Kulkarni requested Inverter / UPS Installation (WLX-DEMO-1003).',
        link: `/worker/bookings`,
        is_read: false,
      },
      {
        user_id: admin.id,
        type: 'worker_pending',
        title: 'Worker Awaiting Verification',
        message: 'Karthik Reddy registered as Mechanic and is awaiting approval.',
        link: '/admin/workers',
        is_read: false,
      },
    ]);
  }

  console.log('[WORKLX Demo Seed] Complete!');
  console.log('--- TEST ACCOUNTS ONLY (NOT FOR PRODUCTION) ---');
  console.log('Admin:  admin@worklx.test   / WorklxDemo@123');
  console.log('Seeker: seeker@worklx.test  / WorklxDemo@123');
  console.log('Worker: worker@worklx.test  / WorklxDemo@123');

  if (!skipExit) process.exit(0);
}

if (require.main === module) {
  runDemoSeed().catch((err) => {
    console.error('[WORKLX Demo Seed] Error:', err);
    process.exit(1);
  });
}

module.exports = { runDemoSeed, CATEGORIES, DEFAULT_SETTINGS };
