import React from 'react';
import FollowUpSettings from './FollowUp/FollowUpSettings';
import FollowUpTable from './FollowUp/FollowUpTable';
import './FollowUp/FollowUp.css';

const FollowUpPage = () => {
  return (
    <div className="followup-container">
      <header className="followup-header">
        <h1 className="followup-title">Smart Follow-Up System</h1>
        <p className="text-gray-500 font-medium text-lg">Automate your customer reach-outs with intelligent scheduling and AI voice bots.</p>
      </header>

      <FollowUpSettings />
      <FollowUpTable />
    </div>
  );
};

export default FollowUpPage;
