import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Login() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-4xl space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Login Portal</h1>
          <p className="text-muted-foreground">Choose your login type</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Staff Login</CardTitle>
              <CardDescription>Admin / Doctor / Reception / Pharmacy / Lab / Accounts</CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/login/staff">
                <Button className="w-full">Continue as Staff</Button>
              </Link>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Patient Login</CardTitle>
              <CardDescription>Login with phone number and password</CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/login/patient">
                <Button className="w-full" variant="outline">Continue as Patient</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

