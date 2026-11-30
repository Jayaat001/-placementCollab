import { useState } from "react";
import PageHeader from "../../components/PageHeader";
import Tabs from "../../components/Tabs";
import { toast } from "../../components/Toast";
import ApplicationTracker from "../../components/placement/ApplicationTracker";
import ResourceBrowser from "../../components/placement/ResourceBrowser";
import useApi from "../../hooks/useApi";
import { createApplication, getApplications } from "../../services/placementService";

export default function Placement() {
  const [tab, setTab] = useState("resources");
  const appsQ = useApi(getApplications, []);
  const trackedIds = new Set((appsQ.data || []).map((a) => String(a.resource?._id ?? a.resource)));

  const onTrack = async (resource) => {
    try {
      const created = await createApplication({ resourceId: resource._id });
      appsQ.setData((list) => [{ ...created, resource: created?.resource?._id ? created.resource : resource }, ...(list || [])]);
      toast.success(`${resource.companyName} added to your tracker`);
    } catch (err) {
      toast.error(err.status === 409 ? "This opportunity is already in your tracker" : err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Placement preparation" title="Placement preparation" description="Aptitude, reasoning, verbal, technical and HR preparation, company-wise guides, interview experiences and a personal application tracker." />
      <Tabs
        label="Placement sections"
        tabs={[
          { value: "resources", label: "Resources" },
          { value: "tracker", label: "Application tracker", count: appsQ.data?.length },
        ]}
        value={tab}
        onChange={setTab}
      />
      <div role="tabpanel" aria-label={tab === "resources" ? "Resources" : "Application tracker"}>
        {tab === "resources" ? <ResourceBrowser onTrack={onTrack} trackedIds={trackedIds} /> : <ApplicationTracker query={appsQ} />}
      </div>
    </div>
  );
}
