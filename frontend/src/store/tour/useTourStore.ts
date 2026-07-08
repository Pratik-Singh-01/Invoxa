import { create } from 'zustand';

interface TourStore {
  isTourOpen: boolean;
  startTour: () => void;
  endTour: () => void;
}

export const useTourStore = create<TourStore>((set) => ({
  isTourOpen: false,
  startTour: () => set({ isTourOpen: true }),
  endTour: () => set({ isTourOpen: false }),
}));
