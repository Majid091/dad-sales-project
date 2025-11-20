import { useParams } from "react-router-dom";

const LocationPerformance = () => {
  const { locationName } = useParams();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold">Location Performance</h1>
        <p className="text-xl text-muted-foreground">
          Viewing performance for: {locationName}
        </p>
      </div>
    </div>
  );
};

export default LocationPerformance;
