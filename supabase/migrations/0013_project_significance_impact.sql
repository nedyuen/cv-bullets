-- Project-level Significance & Impact, the counterpart of the Achievement
-- field of the same name.

alter table projects
  add column significance_impact text;
