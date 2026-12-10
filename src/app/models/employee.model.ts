export interface Employee {
  id: string | number;
  employeeNumber?: string | number;
  picture?: string;
  name: string;
  email: string | number;
  designation: string;
  department: string;
  presentAddress?: string;
  permanentAddress?: string;
  joiningDate: string;
}