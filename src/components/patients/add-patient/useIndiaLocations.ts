import { useEffect, useState } from "react";

import { API_ROOT } from "@/config/api";
import type { IndiaCity, IndiaState } from "@/components/patients/add-patient/schema";

export function useIndiaLocations(open: boolean, selectedStateId: string) {
  const [indiaStates, setIndiaStates] = useState<IndiaState[]>([]);
  const [indiaCities, setIndiaCities] = useState<IndiaCity[]>([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadStates = async () => {
      setStatesLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/states`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.message || "Failed to load states");
        if (mounted) setIndiaStates(Array.isArray(result?.data) ? result.data : []);
      } catch {
        if (mounted) setIndiaStates([]);
      } finally {
        if (mounted) setStatesLoading(false);
      }
    };
    void loadStates();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!open || !selectedStateId) {
      setIndiaCities([]);
      return () => {
        mounted = false;
      };
    }
    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/cities/${encodeURIComponent(selectedStateId)}`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result?.message || "Failed to load cities");
        if (mounted) setIndiaCities(Array.isArray(result?.data) ? result.data : []);
      } catch {
        if (mounted) setIndiaCities([]);
      } finally {
        if (mounted) setCitiesLoading(false);
      }
    };
    void loadCities();
    return () => {
      mounted = false;
    };
  }, [open, selectedStateId]);

  return {
    citiesLoading,
    indiaCities,
    indiaStates,
    setIndiaCities,
    statesLoading,
  };
}
