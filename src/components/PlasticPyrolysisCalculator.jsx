'use client';

import { useMemo, useState } from 'react';
import { Calculator, RotateCcw, ShieldCheck } from 'lucide-react';
import styles from './PlasticPyrolysisCalculator.module.css';

const fields = [
  {
    name: 'annualFeedstockTonnes',
    label: 'Annual feedstock processed',
    unit: 'tonnes / year',
    help: 'Enter expected tonnes actually processed, not nameplate capacity.',
  },
  {
    name: 'feedstockCostPerTonne',
    label: 'Delivered feedstock cost',
    unit: 'KES / input tonne',
    help: 'Include purchase, collection, sorting and delivery costs where applicable.',
  },
  {
    name: 'gateFeePerTonne',
    label: 'Gate-fee receipt',
    unit: 'KES / input tonne',
    help: 'Use 0 unless a fee received by the operator is supported by a credible agreement.',
  },
  {
    name: 'saleableYieldPercent',
    label: 'Saleable output yield',
    unit: '% of input mass',
    help: 'Your scenario assumption only; no Kedu yield has been measured or confirmed.',
    max: 100,
  },
  {
    name: 'realizedPricePerTonne',
    label: 'Net realized product price',
    unit: 'KES / saleable output tonne',
    help: 'Use a sourced or contracted net price; do not treat an asking price as a sale.',
  },
  {
    name: 'variableProcessingCostPerTonne',
    label: 'Variable processing cost',
    unit: 'KES / input tonne',
    help: 'Include power, labor, maintenance, consumables and transport; avoid double counting.',
  },
  {
    name: 'environmentalSafetyCostPerTonne',
    label: 'Environmental, residue & safety cost',
    unit: 'KES / input tonne',
    help: 'Include monitoring, control, testing, residue handling and safety costs using sourced estimates.',
  },
  {
    name: 'annualFixedOperatingCosts',
    label: 'Annual fixed operating costs',
    unit: 'KES / year',
    help: 'Include fixed staff, site, insurance, administration and recurring service costs.',
  },
  {
    name: 'installedCapex',
    label: 'Installed project CAPEX',
    unit: 'KES total',
    help: 'Use a sourced project estimate including site, equipment, installation and controls.',
  },
];

const emptyInputs = Object.fromEntries(fields.map(({ name }) => [name, '']));
const kesFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 });
const tonnesFormat = new Intl.NumberFormat('en-KE', { maximumFractionDigits: 2 });

function formatKes(value) {
  return `KES ${kesFormat.format(value)}`;
}

function calculateScreen(inputs) {
  if (fields.some(({ name }) => inputs[name] === '')) {
    return { status: 'incomplete' };
  }

  const values = Object.fromEntries(fields.map(({ name }) => [name, Number(inputs[name])]));
  if (Object.values(values).some((value) => !Number.isFinite(value) || value < 0)
      || values.annualFeedstockTonnes <= 0
      || values.installedCapex <= 0
      || values.saleableYieldPercent > 100) {
    return { status: 'invalid' };
  }

  const saleableOutputTonnes = values.annualFeedstockTonnes * values.saleableYieldPercent / 100;
  const productSales = saleableOutputTonnes * values.realizedPricePerTonne;
  const gateFeeReceipts = values.annualFeedstockTonnes * values.gateFeePerTonne;
  const feedstockCost = values.annualFeedstockTonnes * values.feedstockCostPerTonne;
  const variableProcessingCost = values.annualFeedstockTonnes * values.variableProcessingCostPerTonne;
  const environmentalSafetyCost = values.annualFeedstockTonnes * values.environmentalSafetyCostPerTonne;
  const operatingCosts = feedstockCost + variableProcessingCost + environmentalSafetyCost + values.annualFixedOperatingCosts;
  const totalRevenue = productSales + gateFeeReceipts;
  const operatingSurplus = totalRevenue - operatingCosts;
  const breakEvenProductPrice = saleableOutputTonnes > 0
    ? (operatingCosts - gateFeeReceipts) / saleableOutputTonnes
    : null;
  const simplePaybackYears = operatingSurplus > 0 ? values.installedCapex / operatingSurplus : null;
  const calculatedValues = [
    saleableOutputTonnes, productSales, gateFeeReceipts, feedstockCost,
    variableProcessingCost, environmentalSafetyCost, operatingCosts,
    totalRevenue, operatingSurplus, breakEvenProductPrice, simplePaybackYears,
  ].filter((value) => value !== null);

  if (calculatedValues.some((value) => !Number.isFinite(value))) {
    return { status: 'invalid' };
  }

  return {
    status: 'ready',
    saleableOutputTonnes,
    productSales,
    gateFeeReceipts,
    totalRevenue,
    operatingCosts,
    operatingSurplus,
    breakEvenProductPrice,
    simplePaybackYears,
  };
}

export default function PlasticPyrolysisCalculator() {
  const [inputs, setInputs] = useState(emptyInputs);
  const results = useMemo(() => calculateScreen(inputs), [inputs]);

  function updateInput(event) {
    const { name, value } = event.target;
    setInputs((current) => ({ ...current, [name]: value }));
  }

  function clearInputs() {
    setInputs(emptyInputs);
  }

  return (
    <section className={styles.calculator} aria-labelledby="plastic-pyrolysis-calculator-title">
      <div className={styles.heading}>
        <span className={styles.headingIcon}><Calculator size={21} aria-hidden="true" /></span>
        <div>
          <p className={styles.eyebrow}>PLASTIC PYROLYSIS · EARLY SCREEN ONLY</p>
          <h4 id="plastic-pyrolysis-calculator-title">Explore the economics with your assumptions.</h4>
          <p className={styles.headingText}>This calculator contains no Kedu, supplier, market or plant data. Enter sourced estimates to see a simple steady-state operating screen.</p>
        </div>
      </div>

      <div className={styles.notice} role="note">
        <ShieldCheck size={17} aria-hidden="true" />
        <p><strong>Not an investment decision or proof of feasibility.</strong> A positive result does not establish technical performance, permits, environmental acceptability, customer demand or project viability.</p>
      </div>

      <form className={styles.calculatorGrid} noValidate onSubmit={(event) => event.preventDefault()}>
        <div className={styles.inputPanel}>
          <div className={styles.inputPanelHeading}>
            <div><p className={styles.panelLabel}>USER-ENTERED SCENARIO</p><p className={styles.panelHint}>All nine fields are required. Enter 0 only when a cost or receipt is genuinely zero.</p></div>
            <button className={styles.clearButton} type="button" onClick={clearInputs}><RotateCcw size={13} aria-hidden="true" /> Clear</button>
          </div>
          <div className={styles.fieldGrid}>
            {fields.map(({ name, label, unit, help, max }) => {
              const inputId = `pyrolysis-${name}`;
              return (
                <div className={styles.field} key={name}>
                  <div className={styles.fieldHeading}>
                    <label htmlFor={inputId}>{label}</label>
                    <span>{unit}</span>
                  </div>
                  <input
                    id={inputId}
                    name={name}
                    type="number"
                    min="0"
                    max={max}
                    step="any"
                    inputMode="decimal"
                    autoComplete="off"
                    value={inputs[name]}
                    onChange={updateInput}
                    aria-describedby={`${inputId}-help`}
                  />
                  <small id={`${inputId}-help`}>{help}</small>
                </div>
              );
            })}
          </div>
          <p className={styles.inputFootnote}>Inputs stay in this page session only. They are not sent to Kedu and reset when you reload or leave the page.</p>
        </div>

        <div className={styles.resultsPanel} aria-live="polite" aria-atomic="true">
          <p className={styles.resultsLabel}>SCREENING OUTPUT</p>
          {results.status === 'incomplete' && (
            <div className={styles.emptyState}>
              <strong>Enter a complete scenario</strong>
              <p>Results will appear when all fields have values. Use a verified assumption or enter 0 only where appropriate.</p>
            </div>
          )}
          {results.status === 'invalid' && (
            <div className={styles.errorState} role="alert">
              <strong>Check the entered values</strong>
              <p>Annual throughput and CAPEX must be above zero; costs and receipts cannot be negative; yield must be between 0% and 100%.</p>
            </div>
          )}
          {results.status === 'ready' && (
            <dl className={styles.resultsList}>
              <div><dt>Saleable output</dt><dd>{tonnesFormat.format(results.saleableOutputTonnes)} t / year</dd></div>
              <div><dt>Product sales + gate-fee receipts</dt><dd>{formatKes(results.totalRevenue)}</dd></div>
              <div><dt>Stated annual operating costs</dt><dd>{formatKes(results.operatingCosts)}</dd></div>
              <div className={styles.surplusRow}><dt>Operating surplus before exclusions</dt><dd>{formatKes(results.operatingSurplus)}</dd></div>
              <div><dt>Break-even net product price</dt><dd>{results.breakEvenProductPrice === null ? 'Not calculable at 0 output' : `${formatKes(results.breakEvenProductPrice)} / output tonne`}</dd></div>
              <div><dt>Simple payback at steady state</dt><dd>{results.simplePaybackYears === null ? 'Not achieved in this case' : `${tonnesFormat.format(results.simplePaybackYears)} years`}</dd></div>
              <div className={styles.resultsSubtext}><dt>Basis</dt><dd>Undiscounted annual screen; not net profit or a forecast.</dd></div>
            </dl>
          )}
        </div>
      </form>

      <div className={styles.formulaNote}>
        <strong>Formula used</strong>
        <p>Annual operating surplus = product sales + gate-fee receipts − feedstock cost − variable processing cost − environmental, residue and safety cost − fixed annual operating costs. Break-even price covers these stated costs before the exclusions below.</p>
      </div>
      <p className={styles.limitations}>This is not a full project-finance model. It excludes financing, tax, depreciation, working capital, ramp-up, downtime, closure liabilities, contingency, and any costs not entered. Validate inputs with technical studies, supplier quotations, environmental and safety review, and credible off-take evidence before relying on results.</p>
    </section>
  );
}
