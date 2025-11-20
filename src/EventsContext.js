import React, { createContext, useContext, useState, useCallback } from "react";

const EventsContext = createContext();

export const EventsProvider = ({ children }) => {
    const [events, setEvents] = useState([]);
    const MAX_EVENTS = 200;

    const addEvent = useCallback((evt) => {
        setEvents((prev) => {
            const next = [
                {
                    id: Date.now() + Math.random().toString(36).slice(2, 9),
                    time: new Date().toISOString(),
                    ...evt,
                },
                ...prev,
            ];
            if (next.length > MAX_EVENTS) return next.slice(0, MAX_EVENTS);
            return next;
        });
    }, []);

    const clearEvents = useCallback(() => setEvents([]), []);

    const removeEvent = useCallback((id) => {
        setEvents((prev) => prev.filter((e) => e.id !== id));
    }, []);

    return (
        <EventsContext.Provider value={{ events, addEvent, clearEvents, removeEvent }}>
            {children}
        </EventsContext.Provider>
    );
};

export const useEvents = () => {
    const ctx = useContext(EventsContext);
    if (!ctx) throw new Error("useEvents must be used within EventsProvider");
    return ctx;
};
