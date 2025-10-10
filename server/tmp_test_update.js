import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

(async ()=>{
  const base = 'http://localhost:4000';
  try{
    // login
    const login = await axios.post(base + '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
    const token = login.data.token;
    console.log('got token');

    // create bazaar
    const now = Date.now();
    const baz = {
      title: 'Update Test Bazaar',
      description: 'Initial',
      location: 'Test Hall',
      startAt: new Date(now + 86400000).toISOString(),
      endAt: new Date(now + 90000000).toISOString(),
      registrationDeadline: new Date(now + 70000000).toISOString(),
      vendors: [{ name: 'UT Vendor', description: 'v', contact: 'u@example.com' }]
    };
    const created = (await axios.post(base + '/api/events', baz, { headers: { Authorization: 'Bearer ' + token } })).data;
    console.log('created', created._id);

    // update bazaar title and location
    const patch = { title: 'Updated Bazaar Title', location: 'New Hall' };
    const updated = (await axios.patch(base + '/api/events/' + created._id, patch, { headers: { Authorization: 'Bearer ' + token } })).data;
    console.log('updated', updated._id, updated.title, updated.location);

    // attempt to edit after setting startAt to past (should fail)
    // set startAt to yesterday directly in DB to simulate event started
    await axios.patch(base + '/api/events/' + created._id, { startAt: new Date(now - 86400000).toISOString() }, { headers: { Authorization: 'Bearer ' + token } });
    try{
      await axios.patch(base + '/api/events/' + created._id, { title: 'Should Fail' }, { headers: { Authorization: 'Bearer ' + token } });
    }catch(e){
      console.log('expected failure when editing past event:', e.response && e.response.data ? e.response.data : e.message);
    }

    console.log('done');
    process.exit(0);
  }catch(e){
    console.error('ERR', e.response ? e.response.status : e.message, e.response ? e.response.data : e.stack);
    process.exit(1);
  }
})();
