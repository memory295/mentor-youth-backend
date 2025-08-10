import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Plus,
  Users,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/use-toast";

type RegistrationStatus = "pending" | "approved" | "rejected";

type Registration = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: RegistrationStatus;
};

type Event = {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  requiredPeople: number;
  registrations: Registration[];
};

const AdminEvents = () => {
  const { toast } = useToast();
  const [events, setEvents] = useState<Event[]>([]);
  const [newEvent, setNewEvent] = useState({
    title: "",
    date: "",
    location: "",
    description: "",
    requiredPeople: 1,
  });
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  // In your fetchEvents function:
  const fetchEvents = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/events", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch events");

      const data = await response.json();
      setEvents(
        data.events.map((event: any) => ({
          id: event.id,
          title: event.title,
          date: event.date,
          location: event.location,
          description: event.description,
          requiredPeople: event.required_people,
          registrations: [],
        }))
      );
    } catch (error) {
      console.error("Full fetch error:", {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to fetch events",
        variant: "destructive",
      });
    }
  };
  
// In AdminEvents.tsx, modify the handleCreateEvent function:
// In mentor-youth-linkup/src/pages/admin/AdminEvents.tsx
// In mentor-youth-linkup/src/pages/admin/AdminEvents.tsx
const handleCreateEvent = async () => {
  try {
    console.log('Raw newEvent:', JSON.stringify(newEvent, null, 2));
    
    // Validate inputs
    if (!newEvent.title) throw new Error("Title is required");
    if (!newEvent.date) throw new Error("Date and time are required");
    if (!newEvent.location) throw new Error("Location is required");
    if (!newEvent.description) throw new Error("Description is required");
    if (!Number.isInteger(newEvent.requiredPeople) || newEvent.requiredPeople < 1) {
      throw new Error("Required people must be a positive integer");
    }

    const requiredPeople = Math.max(1, newEvent.requiredPeople);
    // Parse date in local timezone (CAT, UTC+2)
    const startDate = new Date(newEvent.date);
if (isNaN(startDate.getTime())) {
  throw new Error('Invalid date selected');
}

    // Format dates to YYYY-MM-DD HH:MM:SS in local time
   const formatLocalDate = (date: Date) => {
  const pad = (num: number) => String(num).padStart(2, '0');
  // Convert to ISO string and extract the date/time parts
  const isoString = date.toISOString();
  return `${isoString.slice(0, 10)} ${isoString.slice(11, 19)}`;
};
    const endDate = new Date(startDate.getTime() + 60 * 60 * 1000); // 1 hour later

    const payload = {
      title: newEvent.title,
      description: newEvent.description,
      start_time: formatLocalDate(startDate), // e.g., "2025-07-10 13:20:00"
      end_time: formatLocalDate(endDate), // e.g., "2025-07-10 14:20:00"
      location: newEvent.location,
      required_people: requiredPeople,
    };

    console.log('Final Payload:', JSON.stringify(payload, null, 2));
    console.log("Authorization Token:", localStorage.getItem("token"));

    const response = await fetch("http://localhost:5000/api/events", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Backend Error:", JSON.stringify(data, null, 2));
      throw new Error(data.message || "Event creation failed");
    }

    setEvents([...events, {
      id: data.id,
      title: data.title,
      date: data.start_time, // Map start_time to date for frontend
      location: data.location,
      description: data.description,
      requiredPeople: data.required_people,
      registrations: [],
    }]);
    setIsCreateDialogOpen(false);
    setNewEvent({ title: "", date: "", location: "", description: "", requiredPeople: 0 });
    toast({ title: "Success", description: "Event created!" });
  } catch (error) {
    console.error("Creation Error:", error);
    toast({
      title: "Error",
      description: error instanceof Error ? error.message : "Failed to create event",
      variant: "destructive",
    });
  }
};

  const handleApproveRegistration = async (
    eventId: string,
    registrationId: string
  ) => {
    try {
      const response = await fetch(
        `/api/events/${eventId}/participants/${registrationId}/approve`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to approve registration");
      }

      setEvents(
        events.map((event) => {
          if (event.id === eventId) {
            const updatedRegistrations = event.registrations.map((reg) => {
              if (reg.id === registrationId) {
                return { ...reg, status: "approved" as const };
              }
              return reg;
            });
            return { ...event, registrations: updatedRegistrations };
          }
          return event;
        })
      );

      toast({
        title: "Approved",
        description: "Registration approved and notification sent",
      });
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to approve registration",
        variant: "destructive",
      });
    }
  };

  const handleRejectRegistration = (
    eventId: string,
    registrationId: string
  ) => {
    setEvents(
      events.map((event) => {
        if (event.id === eventId) {
          const updatedRegistrations = event.registrations.map((reg) => {
            if (reg.id === registrationId) {
              return { ...reg, status: "rejected" as const };
            }
            return reg;
          });
          return { ...event, registrations: updatedRegistrations };
        }
        return event;
      })
    );

    toast({
      title: "Rejected",
      description: "Registration has been rejected",
    });
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Events</h1>
            <p className="text-muted-foreground">
              Manage mentorship events and workshops
            </p>
          </div>

          <Dialog
            open={isCreateDialogOpen}
            onOpenChange={setIsCreateDialogOpen}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Event
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Event</DialogTitle>
                <DialogDescription>
                  Fill in the details below to schedule a new event.
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="title" className="text-right">
                    Title
                  </Label>
                  <Input
                    id="title"
                    value={newEvent.title}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, title: e.target.value })
                    }
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="date" className="text-right">
                    Date & Time
                  </Label>
                  <Input
                    id="date"
                    type="datetime-local"
                    value={newEvent.date}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, date: e.target.value })
                    }
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="location" className="text-right">
                    Location
                  </Label>
                  <Input
                    id="location"
                    value={newEvent.location}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, location: e.target.value })
                    }
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="requiredPeople" className="text-right">
                    Required People
                  </Label>
                  <Input
                    id="requiredPeople"
                    type="number"
                    value={newEvent.requiredPeople}
                    onChange={(e) =>
                      setNewEvent({
                        ...newEvent,
                        requiredPeople: parseInt(e.target.value) || 0,
                      })
                    }
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="description" className="text-right">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    value={newEvent.description}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, description: e.target.value })
                    }
                    className="col-span-3"
                    rows={4}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsCreateDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleCreateEvent}>Create Event</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <Card key={event.id}>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-primary/10 rounded-full">
                    <Calendar className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold">{event.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {
                        event.registrations.filter(
                          (r) => r.status === "approved"
                        ).length
                      }{" "}
                      / {event.requiredPeople} participants
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>{new Date(event.date).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>{event.location}</span>
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedEvent(event)}
                  >
                    View Registrations
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Registrations Dialog */}
      <Dialog
        open={!!selectedEvent}
        onOpenChange={(open) => !open && setSelectedEvent(null)}
      >
        <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedEvent?.title} - Registrations</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedEvent?.registrations.length ? (
              <div className="space-y-2">
                {selectedEvent.registrations.map((registration) => (
                  <div
                    key={registration.id}
                    className="p-4 border rounded-lg flex justify-between items-center"
                  >
                    <div>
                      <h4 className="font-medium">{registration.userName}</h4>
                      <p className="text-sm text-muted-foreground">
                        {registration.userEmail}
                      </p>
                      <span
                        className={`inline-block mt-1 px-2 py-1 text-xs rounded-full ${
                          registration.status === "approved"
                            ? "bg-green-100 text-green-800"
                            : registration.status === "rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {registration.status}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {registration.status === "pending" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-green-600"
                            onClick={() =>
                              handleApproveRegistration(
                                selectedEvent.id,
                                registration.id
                              )
                            }
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600"
                            onClick={() =>
                              handleRejectRegistration(
                                selectedEvent.id,
                                registration.id
                              )
                            }
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2" />
                <p>No registrations yet</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminEvents;
