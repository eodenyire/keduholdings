'use client';

import { useState } from 'react';
import {
  BadgeCheck, Bike, BusFront, Car, CheckCircle2, CircleAlert, Clock3,
  ClipboardCheck, ShieldCheck, Users,
} from 'lucide-react';
import styles from './KeduRidesOperationsDemo.module.css';

const DRIVER_STEPS = [
  'Demo profile received',
  'Identity review placeholder',
  'Driving credential placeholder',
  'Safety briefing & road test',
  'Eligible for demo assignment',
];

const FLEET_STEPS = [
  'Sample vehicle record',
  'Document review placeholder',
  'Inspection & condition review',
  'Ready in demo only',
];

const INITIAL_DRIVERS = [
  { id: 'driver-demo-01', name: 'Demo Driver 01', town: 'Taveta Town', category: 'Local car', stage: 1 },
  { id: 'driver-demo-02', name: 'Demo Driver 02', town: 'Voi', category: 'Boda', stage: 0 },
  { id: 'driver-demo-03', name: 'Demo Driver 03', town: 'Mwatate', category: 'Group van', stage: 4 },
];

const INITIAL_VEHICLES = [
  { id: 'fleet-demo-01', name: 'Demo Car 01', town: 'Voi', category: 'Private car', capacity: '4 demo seats', stage: 3, assignedDriverId: 'driver-demo-03', serviceHold: false },
  { id: 'fleet-demo-02', name: 'Demo Boda 01', town: 'Taveta Town', category: 'Boda', capacity: '1 demo passenger', stage: 0, assignedDriverId: '', serviceHold: false },
  { id: 'fleet-demo-03', name: 'Demo Van 01', town: 'Mwatate', category: 'Group van', capacity: '8 demo seats', stage: 1, assignedDriverId: '', serviceHold: true },
];

function getDriverStatus(driver) {
  if (driver.stage === DRIVER_STEPS.length - 1) return 'Demo eligible';
  return driver.stage === 0 ? 'New demo case' : 'Review in progress';
}

function getVehicleStatus(vehicle) {
  if (vehicle.serviceHold) return 'Demo service hold';
  if (vehicle.stage === FLEET_STEPS.length - 1) return 'Demo-ready';
  return vehicle.stage === 0 ? 'Profile received' : 'Review in progress';
}

export default function KeduRidesOperationsDemo() {
  const [view, setView] = useState('drivers');
  const [drivers, setDrivers] = useState(INITIAL_DRIVERS);
  const [vehicles, setVehicles] = useState(INITIAL_VEHICLES);
  const [selectedDriverId, setSelectedDriverId] = useState(INITIAL_DRIVERS[0].id);
  const [selectedVehicleId, setSelectedVehicleId] = useState(INITIAL_VEHICLES[0].id);
  const [notice, setNotice] = useState('');

  const selectedDriver = drivers.find((driver) => driver.id === selectedDriverId) || drivers[0];
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId) || vehicles[0];
  const assignedDriver = selectedVehicle?.assignedDriverId
    ? drivers.find((driver) => driver.id === selectedVehicle.assignedDriverId)
    : null;
  const assignedDriverIds = new Set(vehicles.filter((vehicle) => vehicle.assignedDriverId).map((vehicle) => vehicle.assignedDriverId));
  const eligibleDrivers = drivers.filter((driver) => driver.stage === DRIVER_STEPS.length - 1 && (!assignedDriverIds.has(driver.id) || driver.id === selectedVehicle?.assignedDriverId));
  const demoEligibleCount = drivers.filter((driver) => driver.stage === DRIVER_STEPS.length - 1).length;
  const reviewDriverCount = drivers.filter((driver) => driver.stage < DRIVER_STEPS.length - 1).length;
  const readyVehicleCount = vehicles.filter((vehicle) => vehicle.stage === FLEET_STEPS.length - 1 && !vehicle.serviceHold).length;
  const heldVehicleCount = vehicles.filter((vehicle) => vehicle.serviceHold).length;

  function completeDriverCheckpoint() {
    if (!selectedDriver || selectedDriver.stage >= DRIVER_STEPS.length - 1) return;
    const nextStage = selectedDriver.stage + 1;
    setDrivers((current) => current.map((driver) => driver.id === selectedDriver.id ? { ...driver, stage: nextStage } : driver));
    setNotice(nextStage === DRIVER_STEPS.length - 1
      ? `${selectedDriver.name} is now marked demo-eligible in this browser preview.`
      : `Advanced ${selectedDriver.name} to the next sample onboarding checkpoint.`);
  }

  function completeVehicleCheckpoint() {
    if (!selectedVehicle || selectedVehicle.stage >= FLEET_STEPS.length - 1) return;
    const nextStage = selectedVehicle.stage + 1;
    setVehicles((current) => current.map((vehicle) => vehicle.id === selectedVehicle.id ? { ...vehicle, stage: nextStage } : vehicle));
    setNotice(nextStage === FLEET_STEPS.length - 1
      ? `${selectedVehicle.name} is marked demo-ready only; this is not dispatch availability.`
      : `Advanced ${selectedVehicle.name} to the next sample fleet checkpoint.`);
  }

  function assignDriver(driverId) {
    setVehicles((current) => current.map((vehicle) => vehicle.id === selectedVehicle.id ? { ...vehicle, assignedDriverId: driverId } : vehicle));
    const driver = drivers.find((item) => item.id === driverId);
    setNotice(driver ? `Linked ${driver.name} to ${selectedVehicle.name} in this demo only.` : `Removed the sample driver link from ${selectedVehicle.name}.`);
  }

  function toggleServiceHold() {
    const isOnHold = !selectedVehicle.serviceHold;
    setVehicles((current) => current.map((vehicle) => vehicle.id === selectedVehicle.id ? { ...vehicle, serviceHold: isOnHold } : vehicle));
    setNotice(isOnHold
      ? `${selectedVehicle.name} has a simulated service hold.`
      : `${selectedVehicle.name} service hold cleared in the demo; no real vehicle status changed.`);
  }

  return <section className={styles.module} aria-labelledby="rides-ops-title">
    <div className={styles.moduleHeader}>
      <div>
        <p className={styles.kicker}>DRIVER ONBOARDING & FLEET · SANDBOX</p>
        <h3 id="rides-ops-title">A controlled path from applicant to eligible fleet.</h3>
        <p>Walk through how Kedu could review driver readiness, manage vehicle records and link eligible people to sample assets.</p>
      </div>
      <span className={styles.sandboxBadge}><ShieldCheck size={14} /> DEMO DATA ONLY</span>
    </div>

    <div className={styles.disclosure} role="note">
      <CircleAlert size={17} aria-hidden="true" />
      <p><strong>Sandbox only — no real driver or vehicle records.</strong> Names and assets are fictional labels. Do not enter personal details or upload documents: this preview has no application intake, document storage, verification, database or dispatch connection. Checklist completion is not a compliance approval.</p>
    </div>

    <div className={styles.metrics} aria-label="Demo module summary">
      <article><span className={styles.metricIcon}><Users size={16} /></span><div><strong>{drivers.length}</strong><small>sample driver cases</small></div></article>
      <article><span className={styles.metricIcon}><Clock3 size={16} /></span><div><strong>{reviewDriverCount}</strong><small>in sample review</small></div></article>
      <article><span className={styles.metricIcon}><BadgeCheck size={16} /></span><div><strong>{demoEligibleCount}</strong><small>demo-eligible drivers</small></div></article>
      <article><span className={styles.metricIcon}><Car size={16} /></span><div><strong>{readyVehicleCount} / {vehicles.length}</strong><small>demo-ready vehicles</small></div></article>
    </div>

    <div className={styles.workspace}>
      <div className={styles.workspaceTop}>
        <div className={styles.tabs} role="tablist" aria-label="Driver and fleet demo modules">
          <button type="button" role="tab" aria-selected={view === 'drivers'} className={view === 'drivers' ? styles.activeTab : ''} onClick={() => { setView('drivers'); setNotice(''); }}><Users size={15} /> Driver onboarding <span>{drivers.length}</span></button>
          <button type="button" role="tab" aria-selected={view === 'fleet'} className={view === 'fleet' ? styles.activeTab : ''} onClick={() => { setView('fleet'); setNotice(''); }}><Car size={15} /> Fleet management <span>{vehicles.length}</span></button>
        </div>
        <span className={styles.localTag}>INTERACTIONS RESET ON RELOAD</span>
      </div>

      {notice && <p className={styles.notice} role="status"><CheckCircle2 size={15} />{notice}</p>}

      {view === 'drivers' ? <div className={styles.contentGrid} role="tabpanel" aria-label="Driver onboarding demo">
        <div className={styles.recordList}>
          <div className={styles.listHeading}><div><strong>Sample applications</strong><small>Fictional profiles · no contact details</small></div><span>{reviewDriverCount} in review</span></div>
          {drivers.map((driver) => <button type="button" key={driver.id} className={`${styles.recordButton} ${selectedDriver?.id === driver.id ? styles.selectedRecord : ''}`} aria-pressed={selectedDriver?.id === driver.id} onClick={() => { setSelectedDriverId(driver.id); setNotice(''); }}>
            <span className={styles.avatar}>D</span><span className={styles.recordMain}><strong>{driver.name}</strong><small>{driver.town} · {driver.category}</small></span><span className={`${styles.status} ${driver.stage === DRIVER_STEPS.length - 1 ? styles.statusGreen : styles.statusAmber}`}>{getDriverStatus(driver)}</span>
          </button>)}
          <p className={styles.listFoot}>In a real system, access to personal and credential data would be restricted and audited. No such data is shown here.</p>
        </div>

        {selectedDriver && <article className={styles.detailCard}>
          <div className={styles.detailHeader}><span className={styles.detailIcon}><ClipboardCheck size={18} /></span><div><p className={styles.kicker}>DRIVER CASE · {selectedDriver.id.toUpperCase()}</p><h4>{selectedDriver.name}</h4><small>{selectedDriver.town} · {selectedDriver.category} concept</small></div><span className={`${styles.status} ${selectedDriver.stage === DRIVER_STEPS.length - 1 ? styles.statusGreen : styles.statusAmber}`}>{getDriverStatus(selectedDriver)}</span></div>
          <div className={styles.progressTrack} aria-label={`${selectedDriver.stage} of ${DRIVER_STEPS.length - 1} sample checkpoints complete`}><span style={{ width: `${(selectedDriver.stage / (DRIVER_STEPS.length - 1)) * 100}%` }} /></div>
          <ol className={styles.checklist}>{DRIVER_STEPS.map((step, index) => <li key={step} className={index < selectedDriver.stage ? styles.completeStep : index === selectedDriver.stage ? styles.currentStep : ''}><span>{index < selectedDriver.stage ? <CheckCircle2 size={16} /> : <span className={styles.stepDot}>{index + 1}</span>}</span><div><strong>{step}</strong><small>{index < selectedDriver.stage ? 'Demo checkpoint completed' : index === selectedDriver.stage ? 'Current sample checkpoint' : 'Not started in this preview'}</small></div></li>)}</ol>
          <div className={styles.checklistNote}><ShieldCheck size={16} /><span>Actual eligibility criteria, required documents and retention rules must be confirmed before launch. No identity check or credential validation occurs in this prototype.</span></div>
          <button type="button" className={styles.actionButton} onClick={completeDriverCheckpoint} disabled={selectedDriver.stage >= DRIVER_STEPS.length - 1}>{selectedDriver.stage >= DRIVER_STEPS.length - 1 ? 'Demo checkpoints complete' : 'Complete next sample checkpoint'} <CheckCircle2 size={15} /></button>
        </article>}
      </div> : <div className={styles.contentGrid} role="tabpanel" aria-label="Fleet management demo">
        <div className={styles.recordList}>
          <div className={styles.listHeading}><div><strong>Sample fleet register</strong><small>No real plates or telematics</small></div><span>{heldVehicleCount} on demo hold</span></div>
          {vehicles.map((vehicle) => {
            const Icon = vehicle.category === 'Boda' ? Bike : vehicle.category === 'Group van' ? BusFront : Car;
            return <button type="button" key={vehicle.id} className={`${styles.recordButton} ${selectedVehicle?.id === vehicle.id ? styles.selectedRecord : ''}`} aria-pressed={selectedVehicle?.id === vehicle.id} onClick={() => { setSelectedVehicleId(vehicle.id); setNotice(''); }}>
              <span className={styles.vehicleIcon}><Icon size={17} /></span><span className={styles.recordMain}><strong>{vehicle.name}</strong><small>{vehicle.town} · {vehicle.category}</small></span><span className={`${styles.status} ${vehicle.stage === FLEET_STEPS.length - 1 && !vehicle.serviceHold ? styles.statusGreen : styles.statusAmber}`}>{getVehicleStatus(vehicle)}</span>
            </button>;
          })}
          <p className={styles.listFoot}>No registration numbers, owner contacts, uploaded records, GPS, maintenance history or availability feed is connected.</p>
        </div>

        {selectedVehicle && <article className={styles.detailCard}>
          <div className={styles.detailHeader}><span className={styles.detailIcon}><Car size={18} /></span><div><p className={styles.kicker}>FLEET ASSET · {selectedVehicle.id.toUpperCase()}</p><h4>{selectedVehicle.name}</h4><small>{selectedVehicle.town} · {selectedVehicle.category} · {selectedVehicle.capacity}</small></div><span className={`${styles.status} ${selectedVehicle.stage === FLEET_STEPS.length - 1 && !selectedVehicle.serviceHold ? styles.statusGreen : styles.statusAmber}`}>{getVehicleStatus(selectedVehicle)}</span></div>
          <div className={styles.fleetSummary}><div><small>Asset readiness</small><strong>{selectedVehicle.stage} / {FLEET_STEPS.length - 1} checkpoints</strong></div><div><small>Linked demo driver</small><strong>{assignedDriver?.name || 'Not assigned'}</strong></div></div>
          <ol className={styles.checklist}>{FLEET_STEPS.map((step, index) => <li key={step} className={index < selectedVehicle.stage ? styles.completeStep : index === selectedVehicle.stage ? styles.currentStep : ''}><span>{index < selectedVehicle.stage ? <CheckCircle2 size={16} /> : <span className={styles.stepDot}>{index + 1}</span>}</span><div><strong>{step}</strong><small>{index < selectedVehicle.stage ? 'Demo checkpoint completed' : index === selectedVehicle.stage ? 'Current sample checkpoint' : 'Not started in this preview'}</small></div></li>)}</ol>
          <label className={styles.assignmentField}><span>Link an eligible demo driver</span><select value={selectedVehicle.assignedDriverId} onChange={(event) => assignDriver(event.target.value)} disabled={selectedVehicle.serviceHold || selectedVehicle.stage < FLEET_STEPS.length - 1}><option value="">No demo driver linked</option>{eligibleDrivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name} · {driver.town}</option>)}</select><small>Assignment is a browser-only relationship; it does not authorize dispatch.</small></label>
          <div className={styles.fleetActions}><button type="button" className={styles.actionButton} onClick={completeVehicleCheckpoint} disabled={selectedVehicle.stage >= FLEET_STEPS.length - 1}>{selectedVehicle.stage >= FLEET_STEPS.length - 1 ? 'Demo checks complete' : 'Complete next sample checkpoint'} <CheckCircle2 size={15} /></button><button type="button" className={selectedVehicle.serviceHold ? styles.restoreButton : styles.holdButton} onClick={toggleServiceHold}>{selectedVehicle.serviceHold ? 'Clear demo service hold' : 'Place on demo service hold'}</button></div>
          <div className={styles.checklistNote}><ShieldCheck size={16} /><span>Document names and checklist steps are placeholders. Confirm applicable vehicle, inspection and insurance controls with qualified advisers before any operating decision.</span></div>
        </article>}
      </div>}
    </div>
    <p className={styles.moduleFoot}><ShieldCheck size={14} /> Prototype workflow only · in-memory changes · no real application, approval, vehicle record or trip dispatch is created.</p>
  </section>;
}
