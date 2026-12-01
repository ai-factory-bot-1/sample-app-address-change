Feature: Two-stage approval of out-of-state address changes

  @S01
  Scenario: Tax Operations can be chosen as the acting role
    Given I open "/clients"
    When I select "Tax Operations" from "Acting as"
    Then I don't see "Error"

  @S12
  Scenario: The advisor is told before submitting that both approvals are required
    Given I open "/clients/C-1004"
    When I select "FL" from "State"
    Then I see "Supervising Principal"
    And I see "Tax Operations"

  @S01 @S03 @S05 @S08 @S10 @S11 @S13
  Scenario: The first approval leaves the change pending for Tax Operations
    Given I open "/clients/C-1001"
    When I fill in "Street address" with "10 Palm Way"
    And I fill in "City" with "Miami"
    And I select "FL" from "State"
    And I fill in "ZIP code" with "33101"
    And I click "Submit address change"
    Then I see "Awaiting approval"
    And I see "Principal approval"
    And I see "Tax Operations"
    And I see "is waiting for approval"
    When I select "Tax Operations" from "Acting as"
    Then I don't see "Approve address change"
    When I select "Supervising Principal" from "Acting as"
    And I click "Approve address change"
    Then I see "Approved"
    And I see "Tax Operations"
    And I don't see "The new address is effective"
    And I don't see "Approve address change"
    When I select "Advisor" from "Acting as"
    Then I see "is waiting for approval"
    And I see "Waiting for a Tax Operations"
    And I don't see "Submit address change"

  @S04 @S05 @S07 @S08
  Scenario: Tax Operations approval makes the new address effective and is recorded
    Given I open "/clients/C-1002"
    When I fill in "Street address" with "20 Ocean Drive"
    And I fill in "City" with "Miami"
    And I select "FL" from "State"
    And I fill in "ZIP code" with "33139"
    And I click "Submit address change"
    And I select "Supervising Principal" from "Acting as"
    And I click "Approve address change"
    And I select "Tax Operations" from "Acting as"
    Then I see "Needs you"
    When I click "Approve address change"
    Then I see "Approved. The new address is effective."
    And I see "20 Ocean Drive, Miami, FL 33139"
    And I see "Priya Shah"
    And I see "Supervising Principal"
    And I see "Tax Operations"
    And I don't see "Approve address change"
