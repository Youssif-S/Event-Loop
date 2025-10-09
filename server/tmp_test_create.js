import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

(async()=>{
  const base = 'http://localhost:4000';
  try {
    console.log('logging in...');
    const login = await axios.post(base + '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
    const token = login.data.token;
    console.log('token obtained');
    const create = async (b) => {
      const res = await axios.post(base + '/api/events', b, { headers: { Authorization: 'Bearer ' + token } });
      return res.data;
    };

    const now = Date.now();
    const eventsToCreate = [
      {
        title: 'Bazaar Alpha',
        description: 'Hosted by Prof. Alice Johnson',
        location: 'Hall A',
        startAt: new Date(now + 86400000).toISOString(),
        endAt: new Date(now + 90000000).toISOString(),
        registrationDeadline: new Date(now + 70000000).toISOString(),
        vendors: [{ name: 'Alpha Cakes', description: 'Cakes', contact: 'alpha@example.com' }]
      },
      {
        title: 'Bazaar Beta',
        description: 'Hosted by Prof. Bob Smith',
        location: 'Hall B',
        startAt: new Date(now + 172800000).toISOString(),
        endAt: new Date(now + 176400000).toISOString(),
        registrationDeadline: new Date(now + 160000000).toISOString(),
        vendors: [{ name: 'Beta Foods', description: 'Food', contact: 'beta@example.com' }]
      },
      {
        title: 'Science Fair Bazaar',
        description: 'Prof. Clara will join',
        location: 'Main Quad',
        startAt: new Date(now + 259200000).toISOString(),
        endAt: new Date(now + 262800000).toISOString(),
        registrationDeadline: new Date(now + 240000000).toISOString(),
        vendors: [{ name: 'Science Shop', description: 'Kits', contact: 'science@example.com' }]
      }
    ];

    const created = [];
    for (const e of eventsToCreate) {
      try {
        const c = await create(e);
        console.log('created', c._id, c.title);
        created.push(c);
      } catch (err) {
        console.error('create err', err.response ? err.response.status : err.message, err.response ? err.response.data : err.stack);
      }
    }

    // now list upcoming
    const list = await axios.get(base + '/api/events?upcoming=true');
    console.log('\nUPCOMING LIST:');
    console.log(JSON.stringify(list.data, null, 2));

    // search q=Alice
    const s1 = await axios.get(base + "/api/events?q=Alice");
    console.log('\nSEARCH q=Alice:');
    console.log(JSON.stringify(s1.data, null, 2));

    // search type=bazaar
    const s2 = await axios.get(base + "/api/events?type=bazaar");
    console.log('\nSEARCH type=bazaar:');
    console.log(JSON.stringify(s2.data, null, 2));

    console.log('done');
    process.exit(0);
  } catch (e) {
    console.error('ERR', e.response ? e.response.status : e.message, e.response ? e.response.data : e.stack);
    process.exit(1);
  }
})();
