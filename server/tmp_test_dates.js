import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

(async ()=>{
  const base = 'http://localhost:4000';
  try{
    const login = await axios.post(base + '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
    const token = login.data.token;
    console.log('token ok');

    const now = Date.now();
    // 1) invalid create: start after end
    try{
      await axios.post(base + '/api/events', { title:'Bad Dates', startAt:new Date(now+200000).toISOString(), endAt:new Date(now+100000).toISOString() }, { headers:{ Authorization: 'Bearer ' + token } });
      console.error('ERROR: invalid create succeeded unexpectedly');
    }catch(e){
      console.log('invalid create expected failure:', e.response.status, e.response.data);
    }

    // create valid event
    const created = (await axios.post(base + '/api/events', { title:'DateGuard Test', startAt:new Date(now+1000000).toISOString(), endAt:new Date(now+2000000).toISOString() }, { headers:{ Authorization: 'Bearer ' + token } })).data;
    console.log('created', created._id);

    // 2) attempt to set startAt to after existing endAt
    try{
      await axios.patch(base + '/api/events/' + created._id, { startAt: new Date(now+3000000).toISOString() }, { headers:{ Authorization: 'Bearer ' + token } });
      console.error('ERROR: invalid update (start after end) succeeded unexpectedly');
    }catch(e){
      console.log('invalid update start-after-end failed as expected:', e.response.status, e.response.data);
    }

    // 3) attempt to set endAt to before existing startAt
    try{
      await axios.patch(base + '/api/events/' + created._id, { endAt: new Date(now+500000).toISOString() }, { headers:{ Authorization: 'Bearer ' + token } });
      console.error('ERROR: invalid update (end before start) succeeded unexpectedly');
    }catch(e){
      console.log('invalid update end-before-start failed as expected:', e.response.status, e.response.data);
    }

    console.log('done'); process.exit(0);
  }catch(e){console.error('ERR', e.response? e.response.data:e.message); process.exit(1);} })();
