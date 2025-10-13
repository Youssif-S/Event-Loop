import { useState } from 'react';
import Tabs from './Tabs';

export default function RegisterView({ onRegister }) {
  const [activeSubTab, setActiveSubTab] = useState('univ');

  const subTabs = [
    { id: 'univ', label: 'University' },
    { id: 'vendor', label: 'Vendor' }
  ];

  const handleUnivSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      firstName: formData.get('firstName').trim(),
      lastName: formData.get('lastName').trim(),
      email: formData.get('email').trim(),
      password: formData.get('password'),
      uniId: formData.get('uniId').trim(),
      role: formData.get('role')
    };
    await onRegister(data, false);
  };

  const handleVendorSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      email: formData.get('email').trim(),
      password: formData.get('password'),
      companyName: formData.get('companyName').trim()
    };
    await onRegister(data, true);
  };

  return (
    <div>
      <Tabs 
        tabs={subTabs}
        activeTab={activeSubTab}
        onTabChange={setActiveSubTab}
      />

      {activeSubTab === 'univ' && (
        <form onSubmit={handleUnivSubmit}>
          <h3>University Registration</h3>
          <div className="row">
            <div>
              <label>First name</label>
              <input name="firstName" placeholder="Kenshi" required />
            </div>
            <div>
              <label>Last name</label>
              <input name="lastName" placeholder="Man" required />
            </div>
          </div>
          <label>Email</label>
          <input name="email" placeholder="user@guc.edu.eg" required />
          <label>Password</label>
          <input name="password" type="password" placeholder="••••••••" required />
          <label>University ID</label>
          <input name="uniId" placeholder="58-1019" required />
          <label>Requested role (optional)</label>
          <select name="role">
            <option value="student">Student (default)</option>
            <option value="staff">Staff</option>
            <option value="ta">TA</option>
            <option value="professor">Professor</option>
          </select>
          <button className="primary" type="submit">Register (University)</button>
        </form>
      )}

      {activeSubTab === 'vendor' && (
        <form onSubmit={handleVendorSubmit}>
          <h3>Vendor Registration</h3>
          <label>Email</label>
          <input name="email" placeholder="vendor@guc.edu.eg" required />
          <label>Password</label>
          <input name="password" type="password" placeholder="••••••" required />
          <label>Company name</label>
          <input name="companyName" placeholder="Acme Corp" required />
          <button className="primary" type="submit">Register (Vendor)</button>
        </form>
      )}
    </div>
  );
}