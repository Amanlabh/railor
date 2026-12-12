"use client";

import { createContext, useCallback, useContext } from "react";
import { saveResult, type ResultSummary } from "../../lib/recent-views";

export const HistoryScope = createContext("");

export function useRecordResult() {
  const scope = useContext(HistoryScope);
  return useCallback((summary: ResultSummary) => saveResult(scope, summary), [scope]);
}
