export interface PolicySection {
  title: string;
  intro?: string;
  items?: string[];
  bullets?: string[];
}

export interface PolicyDocument {
  title: string;
  intro: string[];
  sections: PolicySection[];
}
