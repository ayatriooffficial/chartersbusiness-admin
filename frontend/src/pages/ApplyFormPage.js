import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import PageLayout from '../components/Layout/PageLayout';
import AdmissionPortal from '../components/Dashboard/AdmissionPortal';

const ApplyFormPage = () => {
    const { applications, refreshApplications } = useAuth();
    const [loadingApps, setLoadingApps] = useState(true);

    useEffect(() => {
        refreshApplications().finally(() => setLoadingApps(false));
    }, [refreshApplications]);

    const latestApp = applications?.[0] || null;



    if (loadingApps) {
        return (
            <PageLayout title={null} subtitle={null} fullWidth={true}>
                <div style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
                    Loading…
                </div>
            </PageLayout>
        );
    }

    return (
        <PageLayout title={null} subtitle={null} fullWidth={true}>
            <div className="w-full flex flex-col bg-transparent">
                <AdmissionPortal existingApplication={latestApp} />
            </div>
        </PageLayout>
    );
};

export default ApplyFormPage;
